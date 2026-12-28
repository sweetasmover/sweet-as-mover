-- Smart Quote Offer Builder: quotation templates, quotation settings and the offers sent to customers.
-- Everything here is additive. Existing bookings, prices, reservations and invoices are not changed.

-- Truck details used on quotations. Trucks stay in one place: the Team and trucks page.
alter table public.vehicles
  add column vehicle_type text not null default 'Truck',
  add column tail_lift boolean not null default false,
  add column equipment text not null default '';

-- Settings are versioned like price_settings: each save adds a row and the newest is used.
create table public.quote_settings (
  id bigint generated always as identity primary key,
  settings jsonb not null,
  created_by uuid references auth.users(id) on delete set null,
  created_by_name text,
  created_at timestamptz not null default now()
);

create table public.quote_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  kind text not null check (kind in ('local_hourly', 'local_fixed', 'regional', 'long_distance', 'shared_load', 'packing', 'labour', 'custom')),
  content jsonb not null,
  is_default boolean not null default false,
  active boolean not null default true,
  sort integer not null default 0,
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- One default for each kind of move.
create unique index quote_templates_one_default on public.quote_templates (kind) where is_default and active;

-- One row per version of an option. A quote is copied in full when it's sent, so later template or price changes never reach it.
create table public.quote_offers (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  option_no integer not null check (option_no between 1 and 26),
  version integer not null default 1 check (version > 0),
  status text not null default 'draft' check (status in ('draft', 'sent', 'viewed', 'accepted', 'declined', 'expired', 'revised', 'cancelled')),
  kind text not null,
  title text not null default '',
  template_id uuid references public.quote_templates(id) on delete set null,
  input jsonb not null,             -- what staff chose, including internal notes (office only)
  offer jsonb,                      -- exactly what the customer was sent; null while it's a draft
  total_cents integer,
  hourly boolean not null default false,
  deposit_cents integer,
  valid_until date,
  token text unique,                -- secret part of the customer's link, made when it's sent
  created_by uuid references auth.users(id) on delete set null,
  created_by_name text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_by_name text,
  sent_at timestamptz,
  sent_via text check (sent_via in ('email', 'sms', 'link')),
  last_sent_at timestamptz,
  send_count integer not null default 0,
  viewed_at timestamptz,
  responded_at timestamptz,
  response_via text check (response_via in ('online', 'office')),
  response_name text,
  response_note text,
  terms_version text,
  unique (booking_id, option_no, version),
  check (status = 'draft' or status = 'cancelled' or (offer is not null and token is not null and sent_at is not null))
);
create index on public.quote_offers (booking_id, created_at);
-- Only one draft of an option at a time, and only one accepted quote per booking.
create unique index quote_offers_one_draft on public.quote_offers (booking_id, option_no) where status = 'draft';
create unique index quote_offers_one_accepted on public.quote_offers (booking_id) where status = 'accepted';

-- A quote that has been sent can't be rewritten, only answered, resent or closed.
create function private.quote_offer_guard() returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at := now();
  if old.sent_at is not null and (
    new.input is distinct from old.input or new.offer is distinct from old.offer or new.total_cents is distinct from old.total_cents
    or new.deposit_cents is distinct from old.deposit_cents or new.valid_until is distinct from old.valid_until or new.token is distinct from old.token
    or new.booking_id is distinct from old.booking_id or new.option_no is distinct from old.option_no or new.version is distinct from old.version
    or new.sent_at is distinct from old.sent_at or new.status = 'draft') then
    raise exception 'quote_already_sent';
  end if;
  if old.responded_at is not null and (new.responded_at is distinct from old.responded_at or new.response_name is distinct from old.response_name
    or new.response_note is distinct from old.response_note or new.terms_version is distinct from old.terms_version) then
    raise exception 'quote_already_answered';
  end if;
  return new;
end $$;
create trigger quote_offers_guard before update on public.quote_offers for each row execute function private.quote_offer_guard();

-- Sends one or more drafts together. Older versions of the same option stop being valid in the same step.
-- p = [{id, token, offer, total_cents, hourly, deposit_cents, valid_until}]
create function public.send_quote_offers(p jsonb, p_via text, p_actor uuid, p_name text) returns void
language plpgsql security definer set search_path = public as $$
declare x jsonb; o quote_offers; b bookings;
begin
  select * into b from bookings where id = (select booking_id from quote_offers where id = (p->0->>'id')::uuid) for update;
  if b.id is null then raise exception 'not_found'; end if;
  if b.status not in ('request', 'needs_review', 'quoted', 'expired') then raise exception 'booking_closed'; end if;
  for x in select * from jsonb_array_elements(p) loop
    select * into o from quote_offers where id = (x->>'id')::uuid and booking_id = b.id for update;
    if o.id is null or o.status <> 'draft' then raise exception 'not_a_draft'; end if;
    if o.updated_at <> (x->>'updated_at')::timestamptz then raise exception 'draft_changed'; end if;
    update quote_offers set status = 'revised' where booking_id = b.id and option_no = o.option_no and id <> o.id and status in ('sent', 'viewed', 'accepted', 'declined', 'expired');
    update quote_offers set status = 'sent', token = x->>'token', offer = x->'offer', total_cents = nullif(x->>'total_cents', '')::int,
      hourly = (x->>'hourly')::boolean, deposit_cents = nullif(x->>'deposit_cents', '')::int, valid_until = (x->>'valid_until')::date,
      sent_at = now(), last_sent_at = now(), sent_via = p_via, sent_by_name = p_name, send_count = 1
    where id = o.id;
    insert into audit_events(booking_id, actor, event, data, simulated)
    values (b.id, p_actor, 'quote_sent', jsonb_build_object('by', p_name, 'offer', o.id, 'option', o.option_no, 'version', o.version, 'via', p_via, 'totalCents', x->'total_cents'), b.is_test);
  end loop;
  -- The booking is only marked as quoted. Its date, crew and calendar entry stay as they were.
  if b.status <> 'quoted' then update bookings set status = 'quoted' where id = b.id; end if;
end $$;

-- Records the customer's answer once. Accepting makes it the booking's current price but never confirms the booking.
create function public.answer_quote_offer(p_id uuid, p_accept boolean, p_name text, p_note text, p_terms text, p_via text, p_actor uuid) returns text
language plpgsql security definer set search_path = public as $$
declare o quote_offers; b bookings; v int;
begin
  -- The booking is locked first, so two options can't both be accepted at the same moment.
  select * into b from bookings where id = (select booking_id from quote_offers where id = p_id) for update;
  select * into o from quote_offers where id = p_id for update;
  if o.id is null then return 'missing'; end if;
  if o.status = (case when p_accept then 'accepted' else 'declined' end) then return 'ok'; end if;
  if o.status not in ('sent', 'viewed') then return 'closed'; end if;
  if o.valid_until < (now() at time zone 'Pacific/Auckland')::date then
    update quote_offers set status = 'expired' where id = o.id;
    return 'expired';
  end if;
  if b.status not in ('request', 'needs_review', 'quoted', 'expired') then return 'booking_closed'; end if;
  if p_accept and exists (select 1 from quote_offers where booking_id = b.id and status = 'accepted') then return 'other_accepted'; end if;

  update quote_offers set status = case when p_accept then 'accepted' else 'declined' end, viewed_at = coalesce(viewed_at, now()),
    responded_at = now(), response_via = p_via, response_name = left(p_name, 120), response_note = nullif(left(p_note, 1000), ''), terms_version = p_terms
  where id = o.id;
  if p_accept then
    update quote_offers set status = 'cancelled' where booking_id = b.id and id <> o.id and status in ('sent', 'viewed');
    select coalesce(max(version), 0) + 1 into v from quote_versions where booking_id = b.id;
    insert into quote_versions(booking_id, version, kind, lines, total_cents, deposit_cents, inputs, accepted_at, terms_version, expires_at)
    values (b.id, v, case when o.hourly then 'hourly_estimate' else 'fixed_approved' end, o.offer->'lines', o.total_cents, o.deposit_cents,
            jsonb_build_object('quoteOffer', o.id, 'includes', o.offer->>'summary', 'hourly', o.hourly), now(), p_terms, null);
    if b.status <> 'quoted' then update bookings set status = 'quoted' where id = b.id; end if;
  end if;
  insert into audit_events(booking_id, actor, event, data, simulated)
  values (b.id, p_actor, case when p_accept then 'quote_accepted' else 'quote_declined' end,
          jsonb_build_object('by', p_name, 'offer', o.id, 'option', o.option_no, 'version', o.version, 'via', p_via, 'totalCents', o.total_cents), b.is_test);
  return 'ok';
end $$;

-- Who can do what: office staff can read; every write goes through the website server, which checks the person's role and the price.
alter table public.quote_settings enable row level security;
alter table public.quote_templates enable row level security;
alter table public.quote_offers enable row level security;
create policy office_read on public.quote_settings for select to authenticated using (private.is_office());
create policy office_read on public.quote_templates for select to authenticated using (private.is_office());
create policy office_read on public.quote_offers for select to authenticated using (private.is_office());
revoke all on public.quote_settings, public.quote_templates, public.quote_offers from anon;
revoke insert, update, delete on public.quote_settings, public.quote_templates, public.quote_offers from authenticated;
revoke all on function public.send_quote_offers(jsonb, text, uuid, text) from public, anon, authenticated;
revoke all on function public.answer_quote_offer(uuid, boolean, text, text, text, text, uuid) from public, anon, authenticated;
grant execute on function public.send_quote_offers(jsonb, text, uuid, text) to service_role;
grant execute on function public.answer_quote_offer(uuid, boolean, text, text, text, text, uuid) to service_role;

-- Starting settings and templates (same as src/lib/quotes/defaults.ts).
insert into public.quote_settings (settings, created_by_name) values ($seed${"general":{"equipmentStatement":"Our truck is equipped with trolleys, securing straps, moving blankets and mattress protectors where required, to help secure and protect your belongings throughout the moving process.","labourEquipmentStatement":"Our team will bring trolleys and basic hand tools where required. A truck, moving blankets and straps aren't included in a labour-only booking.","validDays":14,"deposit":{"required":true,"mode":"percent","percent":20,"cents":null},"paymentTerms":"Final payment is due when the job is finished.","paymentInstructions":"Once you accept, we'll send you an invoice with the payment details. Your booking is confirmed once the deposit is paid and we've confirmed it in writing.","senderName":"","signature":"Sweet as Mover","smsText":"Hi {name}, your Sweet as Mover quote is ready. View and accept it here: {link}","officeCanSend":true},"instant":{"enabled":true,"baseAddress":"25/12 Symes Road, Wigram, Christchurch","baseLat":-43.5527,"baseLng":172.5487,"radiusKm":40,"maxDriveKm":60,"vehicleTypes":[],"moveTypes":["fixed","hourly","helpers"],"review":{"outsideTowns":true,"unmeasured":false,"sameDay":false,"access":false,"heavy":false,"highValue":false,"unknownItems":false,"maxVolumeM3":null}}}$seed$::jsonb, 'Starting settings');
insert into public.quote_templates (name, kind, content, is_default, sort) values
('Local Move: Hourly Rate', 'local_hourly', $seed${"name":"Local Move: Hourly Rate","kind":"local_hourly","body":"Hi {{customer_first_name}},\n\nThank you for considering Sweet as Mover for your upcoming relocation.\n\nWe would be happy to assist you with your move from {{pickup_location}} to {{delivery_location}} at an hourly rate of {{hourly_rate}} including GST.\n\nOur quotation includes:\n* {{vehicle_capacity}} m³ truck {{tail_lift_description}}\n* {{number_of_movers}} professional movers\n* {{core_services}}\n* {{selected_included_services}}\n\n{{equipment_statement}}\n\nBooking details:\n* Moving date: {{moving_date}}\n* Proposed start time: {{proposed_start_time}}\n* Minimum booking: {{minimum_hours}}\n* Estimated duration: {{estimated_duration}}\n* Estimated total: {{estimated_total}}\n* {{yard_to_yard}}\n* Additional charges: {{additional_charges}}\n\n{{exclusions}}\n\n{{special_conditions}}\n\n{{deposit_and_payment_terms}}\n\nIf you are happy with our offer, please accept our quotation so we can finalise your booking.\n\nKind regards,\n{{staff_name}}\n{{signature}}","pricingMode":"hourly","load":"dedicated","timeMode":"estimated","services":{"loading":"included","transport":"included","unloading":"included","protection":"included","placement":"included"},"equipmentStatement":"","conditions":[],"exclusions":[],"deposit":null,"validDays":null}$seed$::jsonb, true, 1),
('Local Move: Fixed Price', 'local_fixed', $seed${"name":"Local Move: Fixed Price","kind":"local_fixed","body":"Hi {{customer_first_name}},\n\nThank you for giving us the opportunity to assist with your upcoming relocation.\n\nWe would be happy to assist you with your move from {{pickup_location}} to {{delivery_location}} for a total fixed price of {{quote_total}} including GST.\n\nOur quotation includes:\n* {{vehicle_capacity}} m³ truck {{tail_lift_description}}\n* {{number_of_movers}} professional movers\n* {{core_services}}\n* {{selected_included_services}}\n\n{{equipment_statement}}\n\nProposed moving arrangements:\n* Moving date: {{moving_date}}\n* Proposed start time: {{proposed_start_time}}\n\n{{additional_services_and_charges}}\n\n{{exclusions}}\n\n{{special_conditions}}\n\n{{deposit_and_payment_terms}}\n\n{{all_inclusive_statement}}\n\nIf you are happy with our offer, please accept our quotation so we can finalise your booking.\n\nKind regards,\n{{staff_name}}\n{{signature}}","pricingMode":"fixed","load":"dedicated","timeMode":"estimated","services":{"loading":"included","transport":"included","unloading":"included","protection":"included","placement":"included"},"equipmentStatement":"","conditions":[],"exclusions":[],"deposit":null,"validDays":null}$seed$::jsonb, true, 2),
('Long Local / Regional Move', 'regional', $seed${"name":"Long Local / Regional Move","kind":"regional","body":"Hi {{customer_first_name}},\n\nThank you for giving us the opportunity to assist with your upcoming relocation.\n\nWe would be happy to assist you with your move from {{pickup_location}} to {{delivery_location}} for a total fixed price of {{quote_total}} including GST.\n\nOur quotation includes:\n* {{vehicle_capacity}} m³ truck {{tail_lift_description}}\n* {{number_of_movers}} professional movers\n* {{core_services}}\n* {{selected_included_services}}\n\n{{equipment_statement}}\n\nProposed moving arrangements:\n* Moving date: {{moving_date}}\n* Proposed start time: {{proposed_start_time}}\n\n{{additional_services_and_charges}}\n\n{{exclusions}}\n\n{{special_conditions}}\n\n{{deposit_and_payment_terms}}\n\n{{all_inclusive_statement}}\n\nIf you are happy with our offer, please accept our quotation so we can finalise your booking.\n\nKind regards,\n{{staff_name}}\n{{signature}}","pricingMode":"fixed","load":"dedicated","timeMode":"estimated","services":{"loading":"included","transport":"included","unloading":"included","protection":"included","placement":"included"},"equipmentStatement":"","conditions":[],"exclusions":[],"deposit":null,"validDays":null}$seed$::jsonb, true, 3),
('Long-Distance / Inter-Island Move', 'long_distance', $seed${"name":"Long-Distance / Inter-Island Move","kind":"long_distance","body":"Hi {{customer_first_name}},\n\nThank you for considering Sweet as Mover for your upcoming relocation from {{pickup_location}} to {{delivery_location}}.\n\nWe would be happy to offer you a total fixed price of {{quote_total}} including GST.\n\nOur quotation includes:\n* {{vehicle_capacity}} m³ truck {{tail_lift_description}}\n* {{number_of_movers}} professional movers\n* {{service_type}}\n* {{core_services}}\n* {{selected_included_services}}\n\n{{equipment_statement}}\n\nProposed relocation schedule:\n* Collection: {{collection_date_or_window}}\n* Proposed collection time: {{proposed_start_time}}\n* Estimated delivery: {{delivery_date_or_window}}\n* Reserved load volume: {{reserved_volume}} m³\n\n{{additional_services_and_charges}}\n\n{{exclusions}}\n\n{{special_conditions}}\n\n{{deposit_and_payment_terms}}\n\n{{all_inclusive_statement}}\n\nIf you are happy with our offer, please accept our quotation so we can finalise your moving arrangements.\n\nKind regards,\n{{staff_name}}\n{{signature}}","pricingMode":"fixed","load":"dedicated","timeMode":"tbc","services":{"loading":"included","transport":"included","unloading":"included","protection":"included","placement":"included"},"equipmentStatement":"","conditions":[],"exclusions":[],"deposit":{"required":true,"mode":"percent","percent":30,"cents":null},"validDays":null}$seed$::jsonb, true, 4),
('Shared Load / Backload', 'shared_load', $seed${"name":"Shared Load / Backload","kind":"shared_load","body":"Hi {{customer_first_name}},\n\nWe would be happy to assist with your relocation from {{pickup_location}} to {{delivery_location}} at a discounted shared-load rate of {{quote_total}} including GST.\n\nOur quotation includes:\n* Reserved truck space of {{reserved_volume}} m³\n* {{number_of_movers}} professional movers\n* {{core_services}}\n* {{selected_included_services}}\n\n{{equipment_statement}}\n\nProposed schedule:\n* Collection: {{collection_date_or_window}}\n* Proposed collection time: {{proposed_start_time}}\n* Estimated delivery: {{delivery_date_or_window}}\n\nAs this is a shared-load service, collection and delivery arrangements are subject to our confirmed truck schedule and availability.\n\n{{additional_services_and_charges}}\n\n{{exclusions}}\n\n{{special_conditions}}\n\n{{deposit_and_payment_terms}}\n\nIf you are happy with our offer, please accept our quotation so we can finalise your booking.\n\nKind regards,\n{{staff_name}}\n{{signature}}","pricingMode":"fixed","load":"shared","timeMode":"tbc","services":{"loading":"included","transport":"included","unloading":"included","protection":"included","placement":"included"},"equipmentStatement":"","conditions":[],"exclusions":[],"deposit":{"required":true,"mode":"percent","percent":30,"cents":null},"validDays":null}$seed$::jsonb, true, 5),
('Packing and Moving Service', 'packing', $seed${"name":"Packing and Moving Service","kind":"packing","body":"Hi {{customer_first_name}},\n\nThank you for giving us the opportunity to assist with your upcoming relocation.\n\nWe would be happy to take care of the packing and moving for your relocation from {{pickup_location}} to {{delivery_location}} for a total fixed price of {{quote_total}} including GST.\n\nOur quotation includes:\n* {{vehicle_capacity}} m³ truck {{tail_lift_description}}\n* {{number_of_movers}} professional movers\n* {{core_services}}\n* {{selected_included_services}}\n\n{{equipment_statement}}\n\nProposed moving arrangements:\n* Moving date: {{moving_date}}\n* Proposed start time: {{proposed_start_time}}\n\n{{additional_services_and_charges}}\n\n{{exclusions}}\n\n{{special_conditions}}\n\n{{deposit_and_payment_terms}}\n\n{{all_inclusive_statement}}\n\nIf you are happy with our offer, please accept our quotation so we can finalise your booking.\n\nKind regards,\n{{staff_name}}\n{{signature}}","pricingMode":"fixed","load":"dedicated","timeMode":"estimated","services":{"loading":"included","transport":"included","unloading":"included","protection":"included","placement":"included","packing":"included","materials":"included"},"equipmentStatement":"","conditions":[],"exclusions":[],"deposit":null,"validDays":null}$seed$::jsonb, true, 6),
('Labour-Only Service', 'labour', $seed${"name":"Labour-Only Service","kind":"labour","body":"Hi {{customer_first_name}},\n\nThank you for considering Sweet as Mover.\n\nWe would be happy to help at {{pickup_location}} at an hourly rate of {{hourly_rate}} including GST for the whole team.\n\nOur quotation includes:\n* {{number_of_movers}} professional movers\n* {{core_services}}\n* {{selected_included_services}}\n\nThis is a labour-only service, so a truck is not included. {{equipment_statement}}\n\nBooking details:\n* Date: {{moving_date}}\n* Proposed start time: {{proposed_start_time}}\n* Minimum booking: {{minimum_hours}}\n* Estimated duration: {{estimated_duration}}\n* Estimated total: {{estimated_total}}\n* Additional charges: {{additional_charges}}\n\n{{exclusions}}\n\n{{special_conditions}}\n\n{{deposit_and_payment_terms}}\n\nIf you are happy with our offer, please accept our quotation so we can finalise your booking.\n\nKind regards,\n{{staff_name}}\n{{signature}}","pricingMode":"hourly","load":"dedicated","timeMode":"estimated","services":{"loading":"included","unloading":"included"},"equipmentStatement":"","conditions":[],"exclusions":[],"deposit":null,"validDays":null}$seed$::jsonb, true, 7),
('Custom Quotation', 'custom', $seed${"name":"Custom Quotation","kind":"custom","body":"Hi {{customer_first_name}},\n\nThank you for giving us the opportunity to assist with your upcoming relocation.\n\nWe would be happy to assist you with your move from {{pickup_location}} to {{delivery_location}} for a total fixed price of {{quote_total}} including GST.\n\nOur quotation includes:\n* {{vehicle_capacity}} m³ truck {{tail_lift_description}}\n* {{number_of_movers}} professional movers\n* {{core_services}}\n* {{selected_included_services}}\n\n{{equipment_statement}}\n\nProposed moving arrangements:\n* Moving date: {{moving_date}}\n* Proposed start time: {{proposed_start_time}}\n\n{{additional_services_and_charges}}\n\n{{exclusions}}\n\n{{special_conditions}}\n\n{{deposit_and_payment_terms}}\n\n{{all_inclusive_statement}}\n\nIf you are happy with our offer, please accept our quotation so we can finalise your booking.\n\nKind regards,\n{{staff_name}}\n{{signature}}","pricingMode":"fixed","load":"dedicated","timeMode":"tbc","services":{},"equipmentStatement":"","conditions":[],"exclusions":[],"deposit":null,"validDays":null}$seed$::jsonb, true, 8);
