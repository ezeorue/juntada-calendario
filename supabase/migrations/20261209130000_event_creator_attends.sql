-- ============================================================================
-- Juntada · quien crea el evento ya asiste
--
-- Un trigger inserta automáticamente al creador en `event_attendees`, así la
-- confirmación no depende del cliente. También rellena los eventos existentes.
-- ============================================================================

create or replace function public.add_event_creator_as_attendee()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.event_attendees (event_id, user_id)
  values (new.id, new.user_id)
  on conflict (event_id, user_id) do nothing;
  return new;
end;
$$;

comment on function public.add_event_creator_as_attendee() is
  'Marca al creador del evento como asistente.';

revoke all on function public.add_event_creator_as_attendee() from public, anon, authenticated;

drop trigger if exists events_creator_attends on public.events;

create trigger events_creator_attends
  after insert on public.events
  for each row
  execute function public.add_event_creator_as_attendee();

-- Eventos creados antes del trigger: el creador también asiste.
insert into public.event_attendees (event_id, user_id)
select e.id, e.user_id
from public.events e
on conflict (event_id, user_id) do nothing;
