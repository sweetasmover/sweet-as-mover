-- Website details the owner can edit (contact details and page wording). Versioned like pricing:
-- each save adds a row and the newest row is used. Everything here is shown publicly on the website,
-- so anyone may read it (this is the ONLY table anon can read). Only owner/admin staff can save.
create table public.site_settings (
  id bigint generated always as identity primary key,
  settings jsonb not null,
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.site_settings enable row level security;
create policy public_read on public.site_settings for select to anon, authenticated using (true);
create policy admin_write on public.site_settings for insert to authenticated
  with check (private.has_role(array['owner','admin']::public.staff_role[]));
revoke all on public.site_settings from anon, authenticated;
grant select on public.site_settings to anon;
grant select, insert on public.site_settings to authenticated;
grant all on public.site_settings to service_role;
