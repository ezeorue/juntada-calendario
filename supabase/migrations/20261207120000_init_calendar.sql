-- ============================================================================
-- Juntada · esquema inicial
-- Ejecutar una sola vez (Supabase CLI: supabase db push).
-- ============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists citext with schema extensions;

-- ----------------------------------------------------------------------------
-- Perfiles (1:1 con auth.users)
-- ----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username extensions.citext not null,
  color text not null default '#7C5CFF',
  created_at timestamptz not null default now(),
  constraint profiles_username_key unique (username),
  constraint profiles_username_length check (char_length(username::text) between 3 and 24),
  constraint profiles_username_format check (username::text ~ '^[A-Za-z0-9][A-Za-z0-9_.-]{2,23}$'),
  constraint profiles_color_format check (color ~ '^#[0-9A-Fa-f]{6}$')
);

comment on table public.profiles is 'Perfil público de cada integrante del calendario.';
comment on column public.profiles.username is 'Único y case-insensitive (citext). No se puede modificar.';

-- ----------------------------------------------------------------------------
-- Eventos
-- ----------------------------------------------------------------------------
create table public.events (
  id uuid primary key default extensions.gen_random_uuid(),
  title text not null,
  description text,
  event_date date not null,
  start_time time not null,
  end_time time,
  location text not null,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint events_title_check check (char_length(btrim(title)) between 1 and 120),
  constraint events_description_check check (description is null or char_length(description) <= 2000),
  constraint events_location_check check (char_length(btrim(location)) between 1 and 160),
  constraint events_time_check check (end_time is null or end_time > start_time)
);

comment on table public.events is 'Eventos compartidos del grupo.';

create index events_event_date_idx on public.events (event_date, start_time);
create index events_user_id_idx on public.events (user_id);
create index events_created_at_idx on public.events (created_at desc);

-- ----------------------------------------------------------------------------
-- Disponibilidades
-- ----------------------------------------------------------------------------
create table public.availabilities (
  id uuid primary key default extensions.gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  available_date date not null,
  created_at timestamptz not null default now(),
  constraint availabilities_user_date_key unique (user_id, available_date)
);

comment on table public.availabilities is 'Un registro por persona y fecha disponible.';

create index availabilities_date_idx on public.availabilities (available_date);
create index availabilities_user_id_idx on public.availabilities (user_id);

-- ----------------------------------------------------------------------------
-- Configuración privada de la app (solo service_role / Edge Functions)
-- El código de invitación se guarda como salt:sha256, nunca en texto plano.
-- ----------------------------------------------------------------------------
create table public.app_settings (
  key text primary key,
  value text not null,
  created_at timestamptz not null default now()
);

comment on table public.app_settings is 'Configuración server-side. Sin políticas RLS: inaccesible para anon/authenticated.';

create table public.invite_attempts (
  id bigint generated always as identity primary key,
  ip_hash text not null,
  succeeded boolean not null default false,
  created_at timestamptz not null default now()
);

create index invite_attempts_ip_created_idx
  on public.invite_attempts (ip_hash, created_at desc);

comment on table public.invite_attempts is 'Rate limit del código de invitación. Solo service_role.';

-- ----------------------------------------------------------------------------
-- Alta automática de perfil al registrarse en Supabase Auth
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text := btrim(coalesce(new.raw_user_meta_data ->> 'username', ''));
  v_color text := lower(coalesce(new.raw_user_meta_data ->> 'color', '#7c5cff'));
begin
  if v_username !~ '^[A-Za-z0-9][A-Za-z0-9_.-]{2,23}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;

  if v_color !~ '^#[0-9a-f]{6}$' then
    v_color := '#7c5cff';
  end if;

  insert into public.profiles (id, username, color)
  values (new.id, v_username, v_color);

  return new;
exception
  when unique_violation then
    raise exception 'username_taken' using errcode = '23505';
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- El username y otros campos identitarios son inmutables
-- ----------------------------------------------------------------------------
create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id then
    raise exception 'profile_id_immutable' using errcode = '42501';
  end if;

  if new.username::text is distinct from old.username::text then
    raise exception 'username_immutable' using errcode = '42501';
  end if;

  if new.created_at is distinct from old.created_at then
    raise exception 'created_at_immutable' using errcode = '42501';
  end if;

  return new;
end;
$$;

revoke all on function public.protect_profile_fields() from public, anon, authenticated;

create trigger protect_profile_fields_before_update
  before update on public.profiles
  for each row execute function public.protect_profile_fields();

-- ----------------------------------------------------------------------------
-- Disponibilidad de username para el formulario de registro (RPC pública)
-- ----------------------------------------------------------------------------
create or replace function public.is_username_available(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_username is null then false
    when p_username !~ '^[A-Za-z0-9][A-Za-z0-9_.-]{2,23}$' then false
    else not exists (
      select 1
      from public.profiles p
      where p.username = p_username::extensions.citext
    )
  end;
$$;

revoke all on function public.is_username_available(text) from public;
grant execute on function public.is_username_available(text) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.availabilities enable row level security;
alter table public.app_settings enable row level security;
alter table public.invite_attempts enable row level security;

-- Perfiles: lectura para todo el grupo; cada uno solo edita su color.
create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Eventos: lectura compartida; CRUD solo sobre los propios.
create policy "events_select_authenticated"
  on public.events for select
  to authenticated
  using (true);

create policy "events_insert_own"
  on public.events for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "events_update_own"
  on public.events for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "events_delete_own"
  on public.events for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Disponibilidades: lectura compartida; solo se modifican las propias.
create policy "availabilities_select_authenticated"
  on public.availabilities for select
  to authenticated
  using (true);

create policy "availabilities_insert_own"
  on public.availabilities for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "availabilities_update_own"
  on public.availabilities for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "availabilities_delete_own"
  on public.availabilities for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- app_settings e invite_attempts no tienen políticas: solo service_role.
-- (RLS habilitado + permisos revocados = cero acceso desde el cliente.)

-- ----------------------------------------------------------------------------
-- Privilegios explícitos (mínimo necesario)
-- ----------------------------------------------------------------------------
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant update (color) on table public.profiles to authenticated;

revoke all on table public.events from anon, authenticated;
grant select, insert, update, delete on table public.events to authenticated;

revoke all on table public.availabilities from anon, authenticated;
grant select, insert, update, delete on table public.availabilities to authenticated;

revoke all on table public.app_settings from anon, authenticated;
revoke all on table public.invite_attempts from anon, authenticated;
revoke all on sequence public.invite_attempts_id_seq from anon, authenticated;
