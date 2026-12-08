-- Se ejecuta en cada publicación, después de las migraciones (scripts/migrar.mjs).
-- La app entra a la base de datos por el servidor (usuario postgres), nunca por la API pública de Supabase.
-- Esto mantiene la API pública cerrada también para las tablas nuevas: así Supabase no vuelve a avisar
-- de «RLS desactivado» (rls_disabled_in_public) ni de «columnas sensibles expuestas».
do $$
declare t record;
begin
  for t in select schemaname, tablename from pg_tables where schemaname = 'public' and not rowsecurity loop
    execute format('alter table %I.%I enable row level security', t.schemaname, t.tablename);
  end loop;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    execute 'revoke all on all tables in schema public from anon, authenticated';
    execute 'revoke all on all sequences in schema public from anon, authenticated';
  end if;
end $$;
