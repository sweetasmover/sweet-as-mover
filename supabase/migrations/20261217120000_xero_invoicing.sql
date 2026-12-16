-- Xero connection, invoice templates and the invoices raised from bookings.
-- The connection holds sign-in tokens, so it is server-only: RLS on, no policies, no browser grants.
create table public.xero_link (
  id smallint primary key default 1 check (id = 1),
  tenant_id text not null,
  tenant_name text,
  connection_id text,
  refresh_token text not null,
  access_token text,
  access_expires_at timestamptz,
  refreshing_at timestamptz,
  sales_account_code text not null default '4-1450',
  connected_by uuid references auth.users(id) on delete set null,
  connected_by_name text,
  connected_at timestamptz not null default now(),
  last_checked_at timestamptz,
  last_error text
);
alter table public.xero_link enable row level security;
revoke all on public.xero_link from anon, authenticated;

create table public.invoice_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check (kind in ('deposit', 'full', 'balance')),
  percent integer not null default 100 check (percent between 1 and 100),
  due_days integer not null default 2 check (due_days between 0 and 60),
  description text not null,
  email_note text not null default '',
  branding_theme_id text,
  active boolean not null default true,
  sort integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.invoice_templates enable row level security;
revoke all on public.invoice_templates from anon;
create policy office_read on public.invoice_templates for select to authenticated using (private.is_office());
create policy admin_write on public.invoice_templates for all to authenticated
  using (private.has_role(array['owner','admin']::public.staff_role[]))
  with check (private.has_role(array['owner','admin']::public.staff_role[]));

create table public.booking_invoices (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  kind text not null check (kind in ('deposit', 'full', 'balance')),
  status text not null default 'creating' check (status in ('creating', 'draft', 'open', 'paid', 'void')),
  amount_cents integer not null check (amount_cents > 0),
  paid_cents integer not null default 0,
  due_date date not null,
  template_name text,
  xero_invoice_id text unique,
  invoice_number text,
  online_url text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
-- One live invoice of each kind per booking, so a double click can't bill a customer twice.
create unique index booking_invoices_one_live on public.booking_invoices (booking_id, kind) where status <> 'void';
alter table public.booking_invoices enable row level security;
revoke all on public.booking_invoices from anon;
revoke insert, update, delete on public.booking_invoices from authenticated;
create policy office_read on public.booking_invoices for select to authenticated using (private.is_office());

insert into public.invoice_templates (name, kind, percent, due_days, sort, description, email_note) values
('Standard deposit (20%)', 'deposit', 20, 2, 1,
E'{percent}% deposit for {service}\nBooking reference: {reference}\n\nIncludes:\n{includes}\n\n{addresses}\n\nContact: {phone}\n\nDate and Time: {date} | {time}\n\nTotal price: {total}. The balance is invoiced separately.',
'Your date is held for you while we wait for the deposit.'),
('Half up front (50%)', 'deposit', 50, 3, 2,
E'{percent}% deposit for {service}\nBooking reference: {reference}\n\nIncludes:\n{includes}\n\n{addresses}\n\nContact: {phone}\n\nDate and Time: {date} | {time}\n\nTotal price: {total}. The balance is invoiced separately.',
'Your date is held for you while we wait for the deposit.'),
('Full payment up front', 'full', 100, 2, 3,
E'{service}\nBooking reference: {reference}\n\nIncludes:\n{includes}\n\n{addresses}\n\nContact: {phone}\n\nDate and Time: {date} | {time}',
'Your date is held for you while we wait for payment.'),
('Balance after the move', 'balance', 100, 0, 4,
E'{service}: balance to pay\nBooking reference: {reference}\n\nIncludes:\n{includes}\n\n{addresses}\n\nDate and Time: {date} | {time}\n\nAlready invoiced: {invoiced}',
'Thanks for moving with us.');
