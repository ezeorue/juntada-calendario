-- ============================================================================
-- Juntada · Supabase Realtime
-- Publica profiles, events y availabilities para que los cambios lleguen
-- a todos los clientes autenticados sin recargar.
-- ============================================================================

do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    execute 'create publication supabase_realtime';
  end if;
end;
$$;

alter table public.profiles replica identity full;
alter table public.events replica identity full;
alter table public.availabilities replica identity full;

do $$
declare
  table_name text;
begin
  foreach table_name in array array['profiles', 'events', 'availabilities']
  loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = table_name
    ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end;
$$;

-- Las políticas SELECT de RLS se aplican también a Realtime:
-- todos los usuarios autenticados pueden recibir cambios de las tres tablas.
