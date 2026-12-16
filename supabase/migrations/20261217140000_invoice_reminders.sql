-- Reminders for unpaid balance invoices. Each one waits for the office to approve it before anything is emailed.
create table public.invoice_reminders (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.booking_invoices(id) on delete cascade,
  days_overdue integer not null check (days_overdue > 0),
  status text not null default 'pending' check (status in ('pending', 'sent', 'skipped')),
  notified_at timestamptz,
  decided_at timestamptz,
  decided_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (invoice_id, days_overdue)
);
-- A customer never has two reminders waiting for the same invoice.
create unique index invoice_reminders_one_pending on public.invoice_reminders (invoice_id) where status = 'pending';
alter table public.invoice_reminders enable row level security;
revoke all on public.invoice_reminders from anon;
revoke insert, update, delete on public.invoice_reminders from authenticated;
create policy office_read on public.invoice_reminders for select to authenticated using (private.is_office());
