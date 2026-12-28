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

-- 3) Quotations: private to the office, frozen once sent, answered once, and accepting never confirms the booking.
do $$
declare bid uuid; a uuid; b2 uuid; ts text; st text; n int; out text := '';
begin
  perform public.create_booking_request('{"refPrefix":"H","service":"helpers","status":"request","isTest":true,"when":{"date":"2027-02-15","time":"8:00 am","flexible":false},"contact":{"name":"T","email":"t@example.co.nz","phone":"0211234567","notes":""},"stops":[{"kind":"job","address":"1 A St","flags":[]}],"quote":{"kind":"helpers_estimate","lines":[],"totalCents":26000,"depositCents":5200},"inputs":{}}'::jsonb);
  select id into bid from public.bookings order by created_at desc limit 1;
  insert into public.quote_offers(booking_id, option_no, kind, input) values (bid, 1, 'custom', '{"internalNote":"secret"}') returning id into a;
  insert into public.quote_offers(booking_id, option_no, kind, input) values (bid, 2, 'custom', '{}') returning id into b2;
  select jsonb_agg(jsonb_build_object('id', id, 'updated_at', updated_at, 'token', repeat(option_no::text, 32), 'offer', '{"lines":[],"summary":"x"}'::jsonb, 'total_cents', 50000, 'hourly', false, 'deposit_cents', 10000, 'valid_until', '2099-01-01'))::text into ts
    from public.quote_offers where booking_id = bid;
  perform public.send_quote_offers(ts::jsonb, 'link', null, 'Test');
  begin update public.quote_offers set total_cents = 1 where id = a; out := out || 'sent quote CHANGED (bad); ';
  exception when raise_exception then out := out || 'sent quote frozen (good); '; end;
  begin set local role anon; perform count(*) from public.quote_offers; out := out || 'anon CAN read (bad); ';
  exception when insufficient_privilege then out := out || 'anon blocked (good); '; end;
  reset role;
  set local role authenticated;
  perform set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001","role":"authenticated"}', true);
  select count(*) into n from public.quote_offers; out := out || 'non-staff see ' || n || ' quotes and ';
  select count(*) into n from public.quote_templates; out := out || n || ' templates; ';
  begin update public.quote_offers set status = 'accepted'; out := out || 'signed-in user CAN write (bad); ';
  exception when insufficient_privilege then out := out || 'signed-in writes blocked (good); '; end;
  reset role;
  out := out || 'anon can answer directly: ' || has_function_privilege('anon', 'public.answer_quote_offer(uuid,boolean,text,text,text,text,uuid)', 'execute') || '; ';
  out := out || 'signed-in can send directly: ' || has_function_privilege('authenticated', 'public.send_quote_offers(jsonb,text,uuid,text)', 'execute') || '; ';
  out := out || 'accept A: ' || public.answer_quote_offer(a, true, 'T', '', 'v', 'online', null) || ', again: ' || public.answer_quote_offer(a, true, 'T', '', 'v', 'online', null) || ', then B: ' || public.answer_quote_offer(b2, true, 'T', '', 'v', 'online', null) || '; ';
  select status into st from public.bookings where id = bid;
  select count(*) into n from public.quote_versions where booking_id = bid;
  raise exception 'ROLLBACK_OK: %booking stays "%" with % prices', out, st, n;
end $$;
