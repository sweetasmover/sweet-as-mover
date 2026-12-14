-- Moving Partner network (Phase 1: Christchurch pilot).
-- Public name "Moving Partner"; internally these are subcontractors.
-- Privacy: partners see only approximate job info until a job is assigned to them; customer details live in
-- job_offer_private, readable only by office staff and the assigned partner. Vehicle capacity is office-only.

create type public.partner_status as enum ('submitted', 'under_review', 'info_required', 'approved', 'suspended', 'declined');
create type public.offer_status as enum ('open', 'assigned', 'in_progress', 'completed', 'cancelled');

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  business_name text not null check (length(business_name) between 1 and 160),
  trading_name text,
  owner_name text not null check (length(owner_name) between 1 and 120),
  nzbn text,
  gst_registered boolean not null default false,
  address text,
  mobile text not null,
  email text not null,
  years_experience int check (years_experience between 0 and 80),
  movers_available int check (movers_available between 0 and 50),
  regions text[] not null default '{}',
  services text[] not null default '{}',
  equipment text,
  status public.partner_status not null default 'submitted',
  admin_note text,          -- internal
  message_to_partner text,  -- shown to the partner (e.g. what info is required)
  created_at timestamptz not null default now(),
  approved_at timestamptz
);
create unique index partners_email_unique on public.partners (lower(email));

create table public.partner_vehicles (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  vehicle_type text not null,
  registration text,
  make_model text,
  internal_dimensions text, -- private
  capacity_m3 numeric(6,2), -- private
  payload_kg int,           -- private
  tail_lift boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.partner_payouts (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id),
  amount_cents int not null check (amount_cents >= 0),
  paid_on date not null,
  reference text,
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

create table public.job_offers (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  booking_id uuid references public.bookings(id) on delete set null,
  job_type text not null default 'fixed' check (job_type in ('fixed', 'labour', 'backload', 'single_item')),
  region text not null default 'Christchurch',
  from_area text not null,   -- approximate (suburb/town) only
  to_area text,
  move_date date not null,
  start_time text,
  est_hours numeric(5,2),
  movers_required int not null default 2,
  volume_m3 numeric(7,2),
  property text,
  access_notes text,
  equipment text,
  payout_cents int not null check (payout_cents > 0),  -- what the partner earns, excl GST
  customer_price_cents int,                            -- office only (see view)
  offered_to uuid references public.partners(id),      -- direct offer; null = open to all approved partners
  status public.offer_status not null default 'open',
  partner_id uuid references public.partners(id),
  assigned_at timestamptz,
  started_at timestamptz,
  completed_at timestamptz,
  payout_id uuid references public.partner_payouts(id),
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index on public.job_offers (status, move_date);

create table public.job_offer_private (
  offer_id uuid primary key references public.job_offers(id) on delete cascade,
  customer_name text,
  customer_phone text,
  pickup_address text,
  dropoff_address text,
  instructions text
);

create table public.job_offer_events (
  id bigint generated always as identity primary key,
  offer_id uuid not null references public.job_offers(id) on delete cascade,
  actor uuid,
  event text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- Helpers -------------------------------------------------------------------
create or replace function private.my_partner_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.partners where user_id = auth.uid()
$$;
create or replace function private.my_approved_partner_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from public.partners where user_id = auth.uid() and status = 'approved'
$$;

-- Row level security ---------------------------------------------------------
alter table public.partners enable row level security;
alter table public.partner_vehicles enable row level security;
alter table public.partner_payouts enable row level security;
alter table public.job_offers enable row level security;
alter table public.job_offer_private enable row level security;
alter table public.job_offer_events enable row level security;

create policy office_all on public.partners for all to authenticated using (private.is_office()) with check (private.is_office());
create policy self_read on public.partners for select to authenticated using (user_id = auth.uid());

create policy office_all on public.partner_vehicles for all to authenticated using (private.is_office()) with check (private.is_office());
-- partners read their own vehicles through partner_vehicles_public (no capacity columns)

create policy office_all on public.partner_payouts for all to authenticated using (private.is_office()) with check (private.is_office());
create policy self_read on public.partner_payouts for select to authenticated using (partner_id = private.my_partner_id());

create policy office_all on public.job_offers for all to authenticated using (private.is_office()) with check (private.is_office());
-- partners read job_offers only through partner_job_offers (hides the customer price)

create policy office_all on public.job_offer_private for all to authenticated using (private.is_office()) with check (private.is_office());
create policy assigned_read on public.job_offer_private for select to authenticated using (
  exists (select 1 from public.job_offers o where o.id = offer_id and o.partner_id = private.my_partner_id() and o.status in ('assigned', 'in_progress', 'completed'))
);

create policy office_all on public.job_offer_events for all to authenticated using (private.is_office()) with check (private.is_office());

-- Partner-facing views (run as owner; filter by the caller) ------------------
create view public.partner_job_offers with (security_barrier) as
  select o.id, o.reference, o.job_type, o.region, o.from_area, o.to_area, o.move_date, o.start_time, o.est_hours,
         o.movers_required, o.volume_m3, o.property, o.access_notes, o.equipment, o.payout_cents,
         (o.offered_to is not null) as is_direct_offer, o.status,
         (o.partner_id = private.my_partner_id()) as is_mine,
         o.assigned_at, o.started_at, o.completed_at, (o.payout_id is not null) as is_paid, o.created_at
  from public.job_offers o
  where (o.status = 'open' and private.my_approved_partner_id() is not null
          and (o.offered_to is null or o.offered_to = private.my_approved_partner_id()))
     or (o.partner_id is not null and o.partner_id = private.my_partner_id());

create view public.partner_vehicles_public with (security_barrier) as
  select v.id, v.partner_id, v.vehicle_type, v.registration, v.make_model, v.tail_lift
  from public.partner_vehicles v where v.partner_id = private.my_partner_id();

-- Actions --------------------------------------------------------------------
-- Public application form. Anyone can apply; nothing is visible to the public afterwards.
create or replace function public.submit_partner_application(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid; v jsonb; n int := 0;
begin
  if coalesce(trim(p->>'business_name'), '') = '' or coalesce(trim(p->>'owner_name'), '') = ''
     or coalesce(trim(p->>'mobile'), '') = '' or coalesce(p->>'email', '') !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'missing_required';
  end if;
  if exists (select 1 from partners where lower(email) = lower(p->>'email')) then raise exception 'already_applied'; end if;
  insert into partners(business_name, trading_name, owner_name, nzbn, gst_registered, address, mobile, email,
                       years_experience, movers_available, regions, services, equipment)
  values (left(trim(p->>'business_name'), 160), nullif(left(trim(p->>'trading_name'), 160), ''), left(trim(p->>'owner_name'), 120),
          nullif(left(trim(p->>'nzbn'), 20), ''), coalesce((p->>'gst_registered')::boolean, false), nullif(left(trim(p->>'address'), 300), ''),
          left(trim(p->>'mobile'), 30), lower(left(trim(p->>'email'), 200)),
          nullif(p->>'years_experience', '')::int, nullif(p->>'movers_available', '')::int,
          coalesce(array(select left(x, 40) from jsonb_array_elements_text(coalesce(p->'regions', '[]')) x limit 20), '{}'),
          coalesce(array(select left(x, 40) from jsonb_array_elements_text(coalesce(p->'services', '[]')) x limit 20), '{}'),
          nullif(left(trim(p->>'equipment'), 500), ''))
  returning id into pid;
  for v in select * from jsonb_array_elements(coalesce(p->'vehicles', '[]')) loop
    n := n + 1; exit when n > 10;
    insert into partner_vehicles(partner_id, vehicle_type, registration, make_model, internal_dimensions, capacity_m3, payload_kg, tail_lift)
    values (pid, left(coalesce(nullif(trim(v->>'vehicle_type'), ''), 'Truck'), 60), nullif(left(trim(v->>'registration'), 12), ''),
            nullif(left(trim(v->>'make_model'), 80), ''), nullif(left(trim(v->>'internal_dimensions'), 80), ''),
            nullif(v->>'capacity_m3', '')::numeric, nullif(v->>'payload_kg', '')::int, coalesce((v->>'tail_lift')::boolean, false));
  end loop;
  return pid;
end $$;

-- Links a signed-in, email-confirmed user to their application (same email).
create or replace function public.claim_partner_account() returns uuid
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); em text; pid uuid;
begin
  if uid is null then return null; end if;
  select id into pid from partners where user_id = uid;
  if pid is not null then return pid; end if;
  select email into em from auth.users where id = uid and email_confirmed_at is not null;
  if em is null then return null; end if;
  update partners set user_id = uid where user_id is null and lower(email) = lower(em) returning id into pid;
  return pid;
end $$;

-- Accept an open offer. Only one partner can ever win: the update only succeeds while the offer is still open.
create or replace function public.accept_job_offer(offer uuid) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := private.my_approved_partner_id(); ok boolean;
begin
  if me is null then raise exception 'not_approved'; end if;
  update job_offers set status = 'assigned', partner_id = me, assigned_at = now()
  where id = offer and status = 'open' and (offered_to is null or offered_to = me);
  ok := found;
  if ok then insert into job_offer_events(offer_id, actor, event) values (offer, auth.uid(), 'accepted'); end if;
  return ok;
end $$;

-- Partner moves their own job forward: assigned -> in_progress -> completed.
create or replace function public.update_my_job(offer uuid, next_status text) returns boolean
language plpgsql security definer set search_path = public as $$
declare me uuid := private.my_partner_id();
begin
  if me is null then raise exception 'not_partner'; end if;
  if next_status = 'in_progress' then
    update job_offers set status = 'in_progress', started_at = now() where id = offer and partner_id = me and status = 'assigned';
  elsif next_status = 'completed' then
    update job_offers set status = 'completed', completed_at = now() where id = offer and partner_id = me and status = 'in_progress';
  else
    raise exception 'bad_status';
  end if;
  if found then insert into job_offer_events(offer_id, actor, event) values (offer, auth.uid(), next_status); end if;
  return found;
end $$;

-- Grants ---------------------------------------------------------------------
revoke all on public.partners, public.partner_vehicles, public.partner_payouts, public.job_offers, public.job_offer_private, public.job_offer_events from anon;
revoke all on public.partner_job_offers, public.partner_vehicles_public from anon;
grant select on public.partner_job_offers, public.partner_vehicles_public to authenticated;
revoke all on function public.submit_partner_application(jsonb) from public;
grant execute on function public.submit_partner_application(jsonb) to anon, authenticated;
revoke all on function public.claim_partner_account() from public, anon;
grant execute on function public.claim_partner_account() to authenticated;
revoke all on function public.accept_job_offer(uuid) from public, anon;
grant execute on function public.accept_job_offer(uuid) to authenticated;
revoke all on function public.update_my_job(uuid, text) from public, anon;
grant execute on function public.update_my_job(uuid, text) to authenticated;
revoke all on function private.my_partner_id(), private.my_approved_partner_id() from public, anon;
grant execute on function private.my_partner_id(), private.my_approved_partner_id() to authenticated;
-- Views are read-only for API users (default privileges would otherwise allow writes through them).
revoke insert, update, delete, truncate, references, trigger on public.partner_job_offers, public.partner_vehicles_public from authenticated, anon;

-- job_offers is office-only under RLS, so the "assigned partner can read private details" check runs as definer.
create or replace function private.is_my_assigned_offer(offer uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.job_offers o where o.id = offer and o.partner_id is not null
                 and o.partner_id = private.my_partner_id() and o.status in ('assigned', 'in_progress', 'completed'))
$$;
revoke all on function private.is_my_assigned_offer(uuid) from public, anon;
grant execute on function private.is_my_assigned_offer(uuid) to authenticated;
drop policy assigned_read on public.job_offer_private;
create policy assigned_read on public.job_offer_private for select to authenticated using (private.is_my_assigned_offer(offer_id));
