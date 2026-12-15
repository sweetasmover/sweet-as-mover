-- Google Calendar connection for posting confirmed bookings to the company calendar.
-- One row only. Holds a Google sign-in token, so it is server-only: RLS is on with no policies and the
-- browser roles have no grants. The site reads and writes it with the secret key.
create table public.google_calendar_link (
  id smallint primary key default 1 check (id = 1),
  account_email text not null,
  calendar_id text not null,
  refresh_token text not null,
  connected_by uuid references auth.users(id) on delete set null,
  connected_by_name text,
  connected_at timestamptz not null default now(),
  last_sync_at timestamptz,
  last_error text
);

alter table public.google_calendar_link enable row level security;
revoke all on public.google_calendar_link from anon, authenticated;
