-- True once the company Google account has also allowed the website to send email (gmail.send, no inbox access).
alter table public.google_calendar_link add column can_send_mail boolean not null default false;
