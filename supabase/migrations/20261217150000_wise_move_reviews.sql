-- Allow reviews copied from the business's Wise Move profile.
alter table public.customer_reviews drop constraint if exists customer_reviews_source_check;
alter table public.customer_reviews add constraint customer_reviews_source_check
  check (source in ('Google', 'Facebook', 'Wise Move', 'Email', 'In person', 'Other'));

-- Wise Move scores reviews out of 10 and shows the job and a relative date ("1 month ago").
-- Keep the original score and a plain-words date instead of forcing them into stars and an exact day.
alter table public.customer_reviews
  add column job text check (length(job) <= 200),
  add column score numeric(3,1) check (score >= 0),
  add column score_out_of int check (score_out_of > 0),
  add column date_label text check (length(date_label) <= 40),
  add constraint customer_reviews_score_pair check ((score is null) = (score_out_of is null) and (score is null or score <= score_out_of));
