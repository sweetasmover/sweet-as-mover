-- Creates a customer, booking, stops, items, first quote version and audit event in ONE transaction.
-- Only the website server (service role) may call it. Prices are computed on the server, never trusted from the browser.
create or replace function public.create_booking_request(p jsonb)
returns table (booking_id uuid, reference text)
language plpgsql security definer set search_path = public as $$
declare
  c_id uuid; b_id uuid; ref text; s jsonb; i jsonb; pos int := 0;
begin
  insert into customers(full_name, email, phone)
  values (p#>>'{contact,name}', lower(p#>>'{contact,email}'), p#>>'{contact,phone}')
  returning id into c_id;

  loop
    ref := 'SAM-' || upper(p->>'refPrefix') || '-' ||
           upper(substr(md5(gen_random_uuid()::text), 1, 6));
    exit when not exists (select 1 from bookings where bookings.reference = ref);
  end loop;

  insert into bookings(reference, service, status, is_test, customer_id, move_date, start_time, date_flexible,
                       details, volume_m3, notes, high_value_items, review_reasons, source)
  values (ref, (p->>'service')::service_type, (p->>'status')::booking_status, (p->>'isTest')::boolean, c_id,
          (p#>>'{when,date}')::date, p#>>'{when,time}', coalesce((p#>>'{when,flexible}')::boolean, false),
          coalesce(p->'details', '{}'), nullif(p->>'volumeM3', '')::numeric, p#>>'{contact,notes}', p->>'highValue',
          coalesce(array(select jsonb_array_elements_text(p->'reviewReasons')), '{}'), coalesce(p->>'source', 'web'))
  returning id into b_id;

  for s in select * from jsonb_array_elements(coalesce(p->'stops', '[]')) loop
    pos := pos + 1;
    insert into booking_stops(booking_id, position, kind, address, property_type, stairs, lift, walk_distance, parking, flags)
    values (b_id, pos, s->>'kind', s->>'address', s->>'property', s->>'stairs', (s->>'lift')::boolean, s->>'walk', s->>'parking',
            coalesce(array(select jsonb_array_elements_text(s->'flags')), '{}'));
  end loop;

  for i in select * from jsonb_array_elements(coalesce(p->'items', '[]')) loop
    insert into booking_items(booking_id, catalog_id, name, quantity, m3_each, dimensions_cm)
    values (b_id, i->>'catalogId', i->>'name', (i->>'quantity')::int, nullif(i->>'m3Each', '')::numeric, i->>'dimensions');
  end loop;

  insert into quote_versions(booking_id, version, kind, lines, total_cents, deposit_cents, inputs, accepted_at, terms_version, expires_at)
  values (b_id, 1, p#>>'{quote,kind}', p#>'{quote,lines}', nullif(p#>>'{quote,totalCents}', '')::int,
          nullif(p#>>'{quote,depositCents}', '')::int, p->'inputs',
          case when (p#>>'{quote,accepted}')::boolean then now() end, p#>>'{quote,termsVersion}',
          now() + make_interval(days => coalesce((p#>>'{quote,validDays}')::int, 14)));

  insert into audit_events(booking_id, event, data, simulated)
  values (b_id, 'request_created', jsonb_build_object('source', coalesce(p->>'source', 'web')), (p->>'isTest')::boolean);

  return query select b_id, ref;
end $$;

revoke all on function public.create_booking_request(jsonb) from public, anon, authenticated;
grant execute on function public.create_booking_request(jsonb) to service_role;
