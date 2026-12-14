-- Partner documents (private storage) and job alerts.

-- Documents ------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('partner-docs', 'partner-docs', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'])
on conflict (id) do nothing;

create table public.partner_documents (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  doc_type text not null check (doc_type in ('driver_licence', 'insurance', 'vehicle_registration', 'wof_cof', 'nzbn_gst', 'other')),
  file_path text not null unique,       -- <partner_id>/<uuid>.<ext> in bucket partner-docs
  file_name text not null,
  expires_on date,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  review_note text,                     -- shown to the partner
  uploaded_by uuid references auth.users(id),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.partner_documents (partner_id, created_at desc);
alter table public.partner_documents enable row level security;
revoke all on public.partner_documents from anon;
create policy office_all on public.partner_documents for all to authenticated using (private.is_office()) with check (private.is_office());
create policy self_read on public.partner_documents for select to authenticated using (partner_id = private.my_partner_id());
create policy self_insert on public.partner_documents for insert to authenticated
  with check (partner_id = private.my_partner_id() and status = 'pending' and reviewed_by is null and review_note is null
              and file_path like (partner_id::text || '/%'));
-- Partners can remove their own documents that haven't been accepted yet.
create policy self_delete on public.partner_documents for delete to authenticated using (partner_id = private.my_partner_id() and status <> 'accepted');

-- Storage: a partner can upload/read/delete only inside their own folder; office staff can read everything.
create policy partner_docs_office_read on storage.objects for select to authenticated
  using (bucket_id = 'partner-docs' and private.is_office());
create policy partner_docs_office_delete on storage.objects for delete to authenticated
  using (bucket_id = 'partner-docs' and private.is_office());
create policy partner_docs_self_read on storage.objects for select to authenticated
  using (bucket_id = 'partner-docs' and (storage.foldername(name))[1] = private.my_partner_id()::text);
create policy partner_docs_self_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'partner-docs' and (storage.foldername(name))[1] = private.my_partner_id()::text);
create policy partner_docs_self_delete on storage.objects for delete to authenticated
  using (bucket_id = 'partner-docs' and (storage.foldername(name))[1] = private.my_partner_id()::text);

-- Alerts ---------------------------------------------------------------------
alter table public.partners
  add column if not exists notify_email boolean not null default true,
  add column if not exists notify_sms boolean not null default false,
  add column if not exists jobs_seen_at timestamptz;

-- Every alert we would send. Rows stay 'held' until email sending is switched on and approved.
create table public.partner_notifications (
  id uuid primary key default gen_random_uuid(),
  partner_id uuid not null references public.partners(id) on delete cascade,
  offer_id uuid references public.job_offers(id) on delete cascade,
  channel text not null check (channel in ('email', 'sms')),
  recipient text not null,
  subject text,
  body text not null,
  status text not null default 'held' check (status in ('held', 'sent', 'failed', 'skipped')),
  error text,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.partner_notifications (status, created_at);
alter table public.partner_notifications enable row level security;
revoke all on public.partner_notifications from anon;
create policy office_all on public.partner_notifications for all to authenticated using (private.is_office()) with check (private.is_office());

-- Partners change only their own alert settings and "jobs seen" time.
create or replace function public.update_my_alerts(email_on boolean, sms_on boolean) returns void
language sql security definer set search_path = public as $$
  update partners set notify_email = email_on, notify_sms = sms_on where id = private.my_partner_id();
$$;
create or replace function public.mark_jobs_seen() returns void
language sql security definer set search_path = public as $$
  update partners set jobs_seen_at = now() where id = private.my_partner_id();
$$;
revoke all on function public.update_my_alerts(boolean, boolean), public.mark_jobs_seen() from public, anon;
grant execute on function public.update_my_alerts(boolean, boolean), public.mark_jobs_seen() to authenticated;
