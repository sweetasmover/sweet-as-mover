-- One staff record per email address (stops accidental double-adds).
create unique index if not exists staff_email_unique on public.staff (lower(email)) where email is not null;
