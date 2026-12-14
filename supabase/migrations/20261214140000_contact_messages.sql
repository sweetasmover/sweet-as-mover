-- Messages from the website Contact form. Saved here first; emailed to the office when email sending is on.
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  email text not null check (length(email) <= 200),
  phone text check (length(phone) <= 40),
  topic text not null default 'general' check (topic in ('general', 'quote', 'booking', 'partner', 'other')),
  message text not null check (length(message) between 1 and 4000),
  status text not null default 'new' check (status in ('new', 'read', 'replied', 'spam')),
  email_status text not null default 'held' check (email_status in ('held', 'sent', 'failed')),
  created_at timestamptz not null default now()
);
create index on public.contact_messages (status, created_at desc);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon;
create policy office_all on public.contact_messages for all to authenticated using (private.is_office()) with check (private.is_office());

-- The website saves messages through this function (no direct table access for the public).
-- Simple flood protection: 3 per email address and 40 in total per 10 minutes.
create or replace function public.submit_contact_message(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare mid uuid; em text := lower(trim(coalesce(p->>'email', '')));
begin
  if coalesce(trim(p->>'name'), '') = '' or coalesce(trim(p->>'message'), '') = '' or em !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'missing_required';
  end if;
  if (select count(*) from contact_messages where email = em and created_at > now() - interval '10 minutes') >= 3
     or (select count(*) from contact_messages where created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'too_many';
  end if;
  insert into contact_messages(name, email, phone, topic, message, email_status)
  values (left(trim(p->>'name'), 120), left(em, 200), nullif(left(trim(coalesce(p->>'phone', '')), 40), ''),
          case when p->>'topic' in ('general', 'quote', 'booking', 'partner', 'other') then p->>'topic' else 'general' end,
          left(trim(p->>'message'), 4000),
          case when p->>'email_status' in ('sent', 'failed') then p->>'email_status' else 'held' end)
  returning id into mid;
  return mid;
end $$;
revoke all on function public.submit_contact_message(jsonb) from public;
grant execute on function public.submit_contact_message(jsonb) to anon, authenticated;
