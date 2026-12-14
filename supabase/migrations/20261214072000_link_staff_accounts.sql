-- When someone signs in for the first time, link them to a staff record with the same email (if one exists).
-- Anyone can request a sign-in link, but only emails pre-added as active staff get dashboard access.
create or replace function private.link_staff_account() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.staff set user_id = new.id
  where user_id is null and lower(email) = lower(new.email);
  return new;
end $$;

create trigger on_auth_user_created_link_staff
after insert on auth.users for each row execute function private.link_staff_account();

-- Staff notes on a booking (internal only)
create table public.booking_notes (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  author uuid references auth.users(id),
  author_name text,
  body text not null check (length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);
alter table public.booking_notes enable row level security;
create policy office_all on public.booking_notes for all to authenticated using (private.is_office()) with check (private.is_office());
