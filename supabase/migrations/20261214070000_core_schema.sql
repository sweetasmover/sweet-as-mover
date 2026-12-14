-- Sweet as Mover core schema. Money is integer cents (NZD). Times are timestamptz (store UTC, show Pacific/Auckland).
create extension if not exists btree_gist;

-- Staff roles --------------------------------------------------------------
create type public.staff_role as enum ('owner', 'admin', 'office', 'driver', 'contractor');

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  full_name text not null,
  email text,
  phone text,
  role public.staff_role not null default 'driver',
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- Helper: is the signed-in user active staff with one of these roles?
create or replace function public.has_role(roles public.staff_role[])
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.staff s where s.user_id = auth.uid() and s.active and s.role = any(roles));
$$;

create or replace function public.is_office() returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(array['owner','admin','office']::public.staff_role[]);
$$;

-- Private fleet settings (never exposed to customers) ----------------------
create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  registration text,
  capacity_m3 numeric(6,2),      -- private
  payload_kg integer,            -- private
  internal_length_cm integer,    -- private
  active boolean not null default true,
  notes text,
  created_at timestamptz not null default now()
);

-- Editable pricing and settings, versioned ----------------------------------
create table public.price_settings (
  id bigint generated always as identity primary key,
  settings jsonb not null,
  note text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);

-- Customers and bookings -----------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  email text not null,
  phone text not null,
  billing_details text,
  created_at timestamptz not null default now()
);
create index on public.customers (lower(email));

create type public.service_type as enum ('fixed', 'hourly', 'helpers', 'enquiry');
create type public.booking_status as enum (
  'request', 'needs_review', 'quoted', 'held', 'confirmed', 'in_progress', 'completed', 'cancelled', 'expired'
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  service public.service_type not null,
  status public.booking_status not null default 'request',
  is_test boolean not null default true,         -- true until launch is approved
  customer_id uuid references public.customers(id),
  move_date date,
  start_time text,
  date_flexible boolean not null default false,
  details jsonb not null default '{}',           -- service-specific inputs (crew, hours, packing...)
  volume_m3 numeric(7,2),                        -- customer may see their own volume
  notes text,
  high_value_items text,
  review_reasons text[] not null default '{}',
  hold_expires_at timestamptz,
  source text not null default 'web',            -- web | phone | admin
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.bookings (status, move_date);

create table public.booking_stops (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  position integer not null,
  kind text not null check (kind in ('pickup', 'dropoff', 'job')),
  address text not null,
  property_type text, stairs text, lift boolean, walk_distance text, parking text,
  flags text[] not null default '{}',
  unique (booking_id, position)
);

create table public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  catalog_id text,
  name text not null,
  quantity integer not null check (quantity > 0),
  m3_each numeric(6,3),
  dimensions_cm text
);

-- Every price shown is versioned with its inputs and the rate snapshot used.
create table public.quote_versions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  version integer not null,
  kind text not null check (kind in ('hourly_estimate', 'fixed_provisional', 'fixed_approved', 'helpers_estimate', 'quote_needed')),
  lines jsonb not null,
  total_cents integer,            -- null = needs a quote, never 0 by default
  deposit_cents integer,
  price_settings_id bigint references public.price_settings(id),
  inputs jsonb not null,
  accepted_at timestamptz,
  terms_version text,
  approved_by uuid references auth.users(id),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  unique (booking_id, version)
);

-- Resource reservations: one truck or staff member cannot be double-booked.
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings(id) on delete cascade,
  vehicle_id uuid references public.vehicles(id),
  staff_id uuid references public.staff(id),
  kind text not null default 'job' check (kind in ('job', 'hold', 'maintenance', 'leave', 'buffer')),
  during tstzrange not null,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  check ((vehicle_id is not null) <> (staff_id is not null)),
  constraint no_vehicle_overlap exclude using gist (vehicle_id with =, during with &&) where (vehicle_id is not null and released_at is null),
  constraint no_staff_overlap exclude using gist (staff_id with =, during with &&) where (staff_id is not null and released_at is null)
);

-- Payments: unverified until staff verify; duplicate provider events count once.
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  method text not null check (method in ('bank_transfer', 'stripe', 'cash', 'waived')),
  amount_cents integer not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'failed', 'refunded', 'review')),
  provider_ref text unique,
  is_test boolean not null default true,
  verified_by uuid references auth.users(id),
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- Audit log -------------------------------------------------------------------
create table public.audit_events (
  id bigint generated always as identity primary key,
  booking_id uuid references public.bookings(id) on delete cascade,
  actor uuid,
  event text not null,
  data jsonb not null default '{}',
  simulated boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.audit_events (booking_id, created_at);

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;
create trigger bookings_touch before update on public.bookings for each row execute function public.touch_updated_at();

-- Row level security: customers never read tables directly. The website server
-- writes with the service role. Office staff read/write via policies below.
alter table public.staff enable row level security;
alter table public.vehicles enable row level security;
alter table public.price_settings enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_stops enable row level security;
alter table public.booking_items enable row level security;
alter table public.quote_versions enable row level security;
alter table public.reservations enable row level security;
alter table public.payments enable row level security;
alter table public.audit_events enable row level security;

create policy office_all on public.staff for all to authenticated using (public.is_office()) with check (public.has_role(array['owner','admin']::public.staff_role[]));
create policy self_read on public.staff for select to authenticated using (user_id = auth.uid());
create policy office_all on public.vehicles for all to authenticated using (public.is_office()) with check (public.is_office());
create policy office_read on public.price_settings for select to authenticated using (public.is_office());
create policy admin_write on public.price_settings for insert to authenticated with check (public.has_role(array['owner','admin']::public.staff_role[]));
create policy office_all on public.customers for all to authenticated using (public.is_office()) with check (public.is_office());
create policy office_all on public.bookings for all to authenticated using (public.is_office()) with check (public.is_office());
create policy office_all on public.booking_stops for all to authenticated using (public.is_office()) with check (public.is_office());
create policy office_all on public.booking_items for all to authenticated using (public.is_office()) with check (public.is_office());
create policy office_all on public.quote_versions for all to authenticated using (public.is_office()) with check (public.is_office());
create policy office_all on public.reservations for all to authenticated using (public.is_office()) with check (public.is_office());
create policy office_all on public.payments for all to authenticated using (public.is_office()) with check (public.is_office());
create policy office_read on public.audit_events for select to authenticated using (public.is_office());
create policy office_insert on public.audit_events for insert to authenticated with check (public.is_office());

-- Drivers/contractors: only their assigned jobs (via reservations).
create policy crew_assigned on public.bookings for select to authenticated using (
  exists (select 1 from public.reservations r join public.staff s on s.id = r.staff_id
          where r.booking_id = bookings.id and r.released_at is null and s.user_id = auth.uid() and s.active)
);
create policy crew_assigned on public.booking_stops for select to authenticated using (
  exists (select 1 from public.reservations r join public.staff s on s.id = r.staff_id
          where r.booking_id = booking_stops.booking_id and r.released_at is null and s.user_id = auth.uid() and s.active)
);
create policy crew_own on public.reservations for select to authenticated using (
  exists (select 1 from public.staff s where s.id = reservations.staff_id and s.user_id = auth.uid())
);

revoke all on function public.has_role(public.staff_role[]) from anon, public;
revoke all on function public.is_office() from anon, public;
grant execute on function public.has_role(public.staff_role[]) to authenticated;
grant execute on function public.is_office() to authenticated;
