-- Allow reviews copied from the business's Wise Move profile.
alter table public.customer_reviews drop constraint if exists customer_reviews_source_check;
alter table public.customer_reviews add constraint customer_reviews_source_check
  check (source in ('Google', 'Facebook', 'Wise Move', 'Email', 'In person', 'Other'));
