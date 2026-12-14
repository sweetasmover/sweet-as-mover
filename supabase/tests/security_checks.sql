-- Run in the Supabase SQL editor. Each block ends by raising ROLLBACK_OK, so nothing is kept.
-- 1) Two overlapping holds for the same truck: the second is rejected; after release it is accepted.
do $$
declare v uuid; msg text := '';
begin
  insert into public.vehicles(name) values ('__test truck') returning id into v;
  insert into public.reservations(vehicle_id, kind, during) values (v, 'hold', tstzrange('2027-02-15 08:00+13','2027-02-15 12:00+13'));
  begin
    insert into public.reservations(vehicle_id, kind, during) values (v, 'hold', tstzrange('2027-02-15 11:00+13','2027-02-15 14:00+13'));
    msg := 'overlap ACCEPTED (bad)';
  exception when exclusion_violation then msg := 'overlap rejected (good)';
  end;
  update public.reservations set released_at = now() where vehicle_id = v;
  insert into public.reservations(vehicle_id, kind, during) values (v, 'hold', tstzrange('2027-02-15 11:00+13','2027-02-15 14:00+13'));
  raise exception 'ROLLBACK_OK: % ; after release a new hold is accepted (good)', msg;
end $$;

-- 2) Customers (anon) cannot read bookings; a signed-in non-staff user sees none; anon cannot call the create function.
do $$
declare r record; n_auth int; can_call boolean; anon_ok text;
begin
  select * into r from public.create_booking_request('{"refPrefix":"H","service":"helpers","status":"request","isTest":true,"when":{"date":"2027-02-15","time":"8:00 am","flexible":false},"contact":{"name":"T","email":"t@example.co.nz","phone":"0211234567","notes":""},"stops":[{"kind":"job","address":"1 A St","flags":[]}],"quote":{"kind":"helpers_estimate","lines":[],"totalCents":26000,"depositCents":5200},"inputs":{}}'::jsonb);
  begin
    set local role anon; perform count(*) from public.bookings; anon_ok := 'anon CAN read (bad)';
  exception when insufficient_privilege then anon_ok := 'anon blocked (good)';
  end;
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
  select count(*) into n_auth from public.bookings;
  reset role;
  select has_function_privilege('anon', 'public.create_booking_request(jsonb)', 'execute') into can_call;
  raise exception 'ROLLBACK_OK: %; non-staff user sees % bookings; anon can call create fn: %', anon_ok, n_auth, can_call;
end $$;
