-- Real customer reviews the office adds by hand (never invented). Published ones are public.
create table public.customer_reviews (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (length(author_name) between 1 and 80),
  suburb text check (length(suburb) <= 80),
  rating int not null check (rating between 1 and 5),
  body text not null check (length(body) between 1 and 2000),
  review_date date,
  source text not null default 'Google' check (source in ('Google', 'Facebook', 'Email', 'In person', 'Other')),
  published boolean not null default true,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
alter table public.customer_reviews enable row level security;
create policy public_read on public.customer_reviews for select to anon, authenticated using (published);
create policy office_all on public.customer_reviews for all to authenticated using (private.is_office()) with check (private.is_office());
revoke all on public.customer_reviews from anon;
grant select on public.customer_reviews to anon;
