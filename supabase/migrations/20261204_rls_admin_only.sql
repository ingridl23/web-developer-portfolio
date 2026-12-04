-- =============================================================================
-- Reglas de acceso (RLS): el público solo puede LEER el contenido del portfolio,
-- y solo la cuenta admin puede crear / editar / borrar.
--
-- ANTES DE CORRER:
--   1. Supabase → Authentication → Users → copiá el "User UID" de tu cuenta admin.
--   2. Reemplazá PEGAR-ACA-TU-USER-UID más abajo por ese UID.
--      (Si no lo reemplazás, el script falla y no se aplica nada.)
--   3. Authentication → Sign In / Providers → desactivá "Allow new users to sign up".
--
-- Para ver qué reglas tenías antes de correr esto:
--   select schemaname, tablename, policyname, cmd, roles, qual, with_check
--   from pg_policies where schemaname in ('public', 'storage');
-- =============================================================================

begin;

-- -----------------------------------------------------------------------------
-- 1. Quién es admin
-- -----------------------------------------------------------------------------
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.admin_users enable row level security;
-- Sin políticas: nadie puede leer ni escribir esta tabla desde la API.

insert into public.admin_users (user_id)
values ('PEGAR-ACA-TU-USER-UID')
on conflict do nothing;

-- security definer para poder consultar admin_users aunque tenga RLS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. Borrar las políticas anteriores de las tablas del portfolio
--    (las políticas permisivas se suman con OR: si queda una vieja que deja
--     escribir a cualquiera, las nuevas no sirven de nada).
-- -----------------------------------------------------------------------------
do $$
declare
  pol record;
begin
  for pol in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('projects', 'technologies', 'certificates', 'contacts')
  loop
    execute format('drop policy %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 3. Contenido público: lectura para todos, escritura solo admin
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['projects', 'technologies', 'certificates']
  loop
    execute format('alter table public.%I enable row level security', t);

    execute format(
      'create policy "public read" on public.%I for select to anon, authenticated using (true)', t);
    execute format(
      'create policy "admin insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format(
      'create policy "admin update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format(
      'create policy "admin delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end $$;

-- -----------------------------------------------------------------------------
-- 4. Mensajes de contacto: privados.
--    Los inserta /api/contact con la service role key (que saltea RLS),
--    así que el público NO necesita ninguna política.
-- -----------------------------------------------------------------------------
alter table public.contacts enable row level security;

create policy "admin read" on public.contacts
  for select to authenticated using ((select public.is_admin()));
create policy "admin delete" on public.contacts
  for delete to authenticated using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- 5. Storage: los buckets son públicos para lectura (getPublicUrl),
--    pero subir / reemplazar / borrar archivos es solo para admin.
-- -----------------------------------------------------------------------------
drop policy if exists "portfolio admin select" on storage.objects;
drop policy if exists "portfolio admin insert" on storage.objects;
drop policy if exists "portfolio admin update" on storage.objects;
drop policy if exists "portfolio admin delete" on storage.objects;

create policy "portfolio admin select" on storage.objects
  for select to authenticated
  using (bucket_id in ('projects', 'technologies', 'certificates', 'cv') and (select public.is_admin()));

create policy "portfolio admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id in ('projects', 'technologies', 'certificates', 'cv') and (select public.is_admin()));

create policy "portfolio admin update" on storage.objects
  for update to authenticated
  using (bucket_id in ('projects', 'technologies', 'certificates', 'cv') and (select public.is_admin()))
  with check (bucket_id in ('projects', 'technologies', 'certificates', 'cv') and (select public.is_admin()));

create policy "portfolio admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id in ('projects', 'technologies', 'certificates', 'cv') and (select public.is_admin()));

-- Límites de tamaño y tipo de archivo por bucket
update storage.buckets
set file_size_limit = 5 * 1024 * 1024, -- 5 MB
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif']
where id in ('projects', 'technologies', 'certificates');

update storage.buckets
set file_size_limit = 10 * 1024 * 1024, -- 10 MB
    allowed_mime_types = array['application/pdf']
where id = 'cv';

commit;
