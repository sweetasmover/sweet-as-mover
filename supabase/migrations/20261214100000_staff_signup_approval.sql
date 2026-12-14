-- Staff self sign-up with owner approval.
-- A new account is only linked once its email is CONFIRMED. If the email matches a staff row the owner
-- already added, it is linked to that row. Otherwise a PENDING, inactive staff row is created; it has no
-- dashboard access until the owner or an admin approves it on the Team page.
alter table public.staff add column if not exists pending boolean not null default false;

create or replace function private.link_staff_account() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is null or new.email is null then return new; end if;
  if exists (select 1 from public.staff where user_id = new.id) then return new; end if;
  -- Moving Partners sign up through the partner portal; they are not staff.
  if new.raw_user_meta_data->>'account_type' = 'partner' or exists (select 1 from public.partners where lower(email) = lower(new.email)) then return new; end if;
  update public.staff set user_id = new.id
  where user_id is null and lower(email) = lower(new.email);
  if not found then
    insert into public.staff(user_id, full_name, email, role, active, pending)
    values (new.id,
            left(coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)), 120),
            lower(new.email), 'office', false, true);
  end if;
  return new;
end $$;
revoke execute on function private.link_staff_account() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_link_staff on auth.users;
create trigger on_auth_user_created_link_staff
after insert or update of email_confirmed_at on auth.users
for each row execute function private.link_staff_account();
