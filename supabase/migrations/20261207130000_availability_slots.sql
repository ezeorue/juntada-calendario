-- ============================================================================
-- Juntada · franjas de disponibilidad (mediodía / noche) + comentario corto
--
-- Cada persona sigue teniendo como máximo una fila por fecha, pero ahora
-- puede marcar una o ambas franjas y dejar una nota de hasta 100 caracteres.
-- Las filas creadas antes de esta migración significaban "disponible ese día",
-- así que se convierten a "mediodía y noche".
-- ============================================================================

alter table public.availabilities
  add column if not exists available_lunch boolean not null default false,
  add column if not exists available_dinner boolean not null default false,
  add column if not exists note text;

comment on column public.availabilities.available_lunch is 'Disponible al mediodía.';
comment on column public.availabilities.available_dinner is 'Disponible a la noche.';
comment on column public.availabilities.note is 'Comentario corto, opcional, máximo 100 caracteres.';

update public.availabilities
set available_lunch = true,
    available_dinner = true
where available_lunch = false
  and available_dinner = false;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.availabilities'::regclass
      and conname = 'availabilities_has_slot'
  ) then
    alter table public.availabilities
      add constraint availabilities_has_slot
      check (available_lunch or available_dinner);
  end if;

  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.availabilities'::regclass
      and conname = 'availabilities_note_length'
  ) then
    alter table public.availabilities
      add constraint availabilities_note_length
      check (note is null or char_length(btrim(note)) between 1 and 100);
  end if;
end
$$;
