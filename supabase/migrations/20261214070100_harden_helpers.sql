alter extension btree_gist set schema extensions;
create schema if not exists private;
grant usage on schema private to authenticated;
alter function public.has_role(public.staff_role[]) set schema private;
alter function public.is_office() set schema private;
create or replace function private.is_office() returns boolean language sql stable security definer set search_path = public as $$
  select private.has_role(array['owner','admin','office']::public.staff_role[]);
$$;
-- Supabase's default event-trigger helper does not need to be callable over the API.
revoke execute on function public.rls_auto_enable() from anon, authenticated, public;
