-- ============================================================================
-- Juntada · asistencias a eventos
--
-- Cada persona puede marcar "Asisto" en cualquier evento. La fila existe solo
-- cuando hay confirmación (off = no asiste), así que el toggle agrega o borra.
-- ============================================================================

create table if not exists public.event_attendees (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (event_id, user_id)
);

comment on table public.event_attendees is 'Confirmaciones de asistencia por evento y persona.';
comment on column public.event_attendees.event_id is 'Evento al que se asiste.';
comment on column public.event_attendees.user_id is 'Persona que confirmó asistencia.';

alter table public.event_attendees enable row level security;

create policy "event_attendees_select_authenticated"
  on public.event_attendees for select
  to authenticated
  using (true);

create policy "event_attendees_insert_own"
  on public.event_attendees for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "event_attendees_delete_own"
  on public.event_attendees for delete
  to authenticated
  using ((select auth.uid()) = user_id);

revoke all on table public.event_attendees from anon, authenticated;
grant select, insert, delete on table public.event_attendees to authenticated;

-- Realtime: que el "Asisto" se vea en todas las ventanas sin recargar.
alter table public.event_attendees replica identity full;

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'event_attendees'
  ) then
    alter publication supabase_realtime add table public.event_attendees;
  end if;
end;
$$;
