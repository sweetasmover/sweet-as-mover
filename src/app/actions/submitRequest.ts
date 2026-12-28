"use server";
import { requestSchema } from "@/lib/booking/schema";
import { fixedEstimate, helperEstimate, hourlyEstimate, longDistance, type Estimate } from "@/lib/pricing";
import { tripType } from "@/lib/tripDistance";
import { checkCoverage } from "@/lib/quotes/settings";
import { TERMS_VERSION } from "@/lib/terms";
import { catalog, customM3, totalVolume } from "@/lib/inventory";
import { stopFlags } from "@/lib/booking/stops";
import { getPricing } from "@/lib/getPricing";
import { todayNZ } from "@/lib/dates";
import { LIVE_BOOKINGS } from "@/lib/supabase/env";
import { adminClient, hasServiceKey } from "@/lib/supabase/admin";
import { OFFICE_EMAIL, SITE_URL, emailReady, sendEmail } from "@/lib/email";
import { bookingAlert } from "@/lib/officeAlert";
import { customerReceipt } from "@/lib/customerEmail";
import { getSite } from "@/lib/getSite";
import type { RequestInput } from "@/lib/booking/schema";

export type SubmitResult =
  | { ok: true; reference: string; saved: boolean; isTest: boolean; emailed: boolean; priced: boolean }
  | { ok: false; error: string };

/** Saves a quote or booking request. Prices are recomputed here; browser totals are ignored. */
export async function submitRequest(raw: unknown): Promise<SubmitResult> {
  const parsed = requestSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "Some details are missing or invalid. Please check the form." };
  const r = parsed.data;
  const w = r.when;
  if (w.mode !== "asap" && w.date < todayNZ()) return { ok: false, error: "Please choose today or a future date." };

  const pc = await getPricing();
  const isTest = !LIVE_BOOKINGS;
  const sameDay = w.mode === "specific" && w.date === todayNZ();
  const dateReasons = [...(sameDay ? ["Same-day request"] : []), ...(w.mode === "asap" ? ["ASAP: customer wants the first available day"] : [])];
  const trip = tripType(r.service === "helpers" ? [] : r.stops.map((s) => s.address));
  // Outside the instant quote rules the request is saved without a price, ready for the Quote Offer Builder.
  const cover = await checkCoverage(r.service, r.service === "helpers" ? [r.address] : r.stops.map((s) => s.address), {
    sameDay: sameDay || w.mode === "asap",
    ...(r.service === "helpers" ? {} : { access: r.stops.some((s) => stopFlags(s).length > 0) }),
    ...(r.service === "hourly" ? { highValue: !!r.highValue } : {}),
    ...(r.service === "fixed" ? {
      volumeM3: totalVolume(r.qty, r.custom), heavy: catalog.some((c) => c.heavy && (r.qty[c.id] ?? 0) > 0), unknownItems: r.custom.some((c) => customM3(c) == null),
    } : {}),
  });
  const manual = !cover.instant;
  const noPrice = <T extends Estimate>(est: T) => longDistance(est, cover.far ? "Long-distance move" : "Price to be confirmed");
  const tripReasons = [...cover.reasons, ...(cover.instant && trip.unknown ? ["Check the distance: an address has no town we recognise"] : [])];
  let payload: Record<string, unknown>;

  if (r.service === "helpers") {
    const est = manual ? noPrice(helperEstimate(r, pc)) : helperEstimate(r, pc);
    payload = {
      refPrefix: "H", service: "helpers", status: est.needsQuote ? "needs_review" : "request",
      details: { helpers: r.helpers, hours: r.hours, packing: r.packing },
      stops: [{ kind: "job", address: r.address, flags: [] }],
      quote: { kind: est.needsQuote ? "quote_needed" : "helpers_estimate", lines: est.lines, totalCents: est.totalCents, depositCents: est.depositCents, validDays: 14 },
      reviewReasons: [...tripReasons, ...dateReasons],
    };
  } else if (r.service === "hourly") {
    const est = manual ? noPrice(hourlyEstimate(r, pc)) : hourlyEstimate(r, pc);
    payload = {
      refPrefix: "R", service: "hourly", status: est.needsQuote || sameDay || w.mode === "asap" ? "needs_review" : "request",
      details: { tier: r.tier, movers: r.movers, bedrooms: r.bedrooms, hours: r.hours, packing: r.packing, packers: r.packers, packingHours: r.packingHours, supplies: r.supplies },
      stops: r.stops.map((s) => ({ ...s, flags: stopFlags(s) })),
      highValue: r.highValue,
      quote: {
        kind: est.needsQuote ? "quote_needed" : "hourly_estimate", lines: est.lines, totalCents: est.totalCents,
        depositCents: est.depositCents, accepted: true, termsVersion: TERMS_VERSION, validDays: 14,
      },
      reviewReasons: [...tripReasons, ...(est.needsQuote && !manual ? ["Unpriced options selected"] : []), ...dateReasons, ...(r.highValue ? ["High-value items"] : [])],
    };
  } else {
    const volume = totalVolume(r.qty, r.custom);
    const accessFlags = r.stops.reduce((n, s) => n + stopFlags(s).length, 0);
    const heavyItems = catalog.filter((c) => c.heavy).reduce((n, c) => n + (r.qty[c.id] ?? 0), 0);
    const customUnknown = r.custom.some((c) => customM3(c) == null);
    const itemCount = Object.values(r.qty).reduce((a, b) => a + b, 0) + r.custom.length;
    if (itemCount === 0) return { ok: false, error: "Please add at least one item." };
    const local = fixedEstimate({ volumeM3: volume, stops: r.stops.length, accessFlags, heavyItems, customUnknown }, pc);
    const est = manual ? noPrice(local) : local;
    payload = {
      refPrefix: "Q", service: "fixed", status: "needs_review", volumeM3: volume,
      details: manual ? {} : { hoursEstimate: est.hours, breakdown: est.breakdown },
      stops: r.stops.map((s) => ({ ...s, flags: stopFlags(s) })),
      items: [
        ...catalog.filter((c) => (r.qty[c.id] ?? 0) > 0).map((c) => ({ catalogId: c.id, name: c.name, quantity: r.qty[c.id], m3Each: c.m3 })),
        ...r.custom.map((c) => ({ name: c.name || "Custom item", quantity: c.qty, m3Each: customM3(c) ?? "", dimensions: [c.lengthCm, c.widthCm, c.heightCm].join("×") })),
      ],
      quote: {
        kind: manual ? "quote_needed" : "fixed_provisional", lines: est.lines, totalCents: est.totalCents, depositCents: est.depositCents,
        accepted: true, termsVersion: TERMS_VERSION, validDays: pc.fixed.quoteValidDays,
      },
      reviewReasons: [
        ...tripReasons,
        "Fixed price needs office approval",
        ...(customUnknown ? ["Custom items missing measurements"] : []),
        ...(heavyItems ? ["Heavy or special items"] : []),
        ...(accessFlags ? ["Access difficulties"] : []),
        ...dateReasons,
      ],
    };
  }

  const full = {
    ...payload, isTest, contact: r.contact, source: "web",
    // The bookings row keeps one date: the day, the roughly-when day or the first day of the range (none for ASAP). The choice itself goes in details.
    when: { date: w.mode === "asap" ? null : w.date, time: w.time, flexible: w.mode !== "specific" },
    details: { ...(payload.details as object), dateMode: w.mode, ...(w.mode === "between" ? { dateTo: w.dateTo } : {}) },
    inputs: { ...r, contact: undefined, pricing: pc },
    priceSettingsId: pc.versionId,
  };

  const priced = (payload.quote as { totalCents: number | null }).totalCents != null;

  if (!hasServiceKey()) {
    // Database not connected yet: nothing is saved.
    return { ok: true, reference: `SAM-${String(payload.refPrefix)}-PREVIEW`, saved: false, isTest: true, emailed: false, priced };
  }
  try {
    const { data, error } = await adminClient().rpc("create_booking_request", { p: full });
    if (error || !data?.[0]) throw error ?? new Error("no data");
    const reference = data[0].reference as string;
    const bookingId = data[0].booking_id as string;
    const facts = {
      reference, totalCents: (payload.quote as { totalCents: number | null }).totalCents ?? null,
      itemCount: (payload.items as { quantity: number }[] | undefined)?.reduce((n, i) => n + i.quantity, 0),
    };
    const [, emailed] = await Promise.all([
      emailOffice(bookingId, r, { ...facts, isTest, reviewReasons: payload.reviewReasons as string[] }),
      isTest ? false : emailCustomer(bookingId, r, { ...facts, priceNote: pc.gstNote }),
    ]);
    return { ok: true, reference, saved: true, isTest, emailed, priced };
  } catch (e) {
    console.error("create_booking_request failed", (e as Error)?.message);
    return { ok: false, error: "Sorry, we couldn't save your request. Please try again or call us." };
  }
}

/**
 * Tells the office about a saved booking and notes the result in its activity list. Awaited on purpose (work left
 * until after the response isn't guaranteed to run), and it never throws: the booking is already safe.
 */
async function emailOffice(bookingId: string, r: RequestInput, b: Parameters<typeof bookingAlert>[0]) {
  if (!(await emailReady())) return;
  try {
    const sent = await sendEmail({ to: OFFICE_EMAIL, replyTo: r.contact.email, ...bookingAlert(b, r, SITE_URL) });
    await adminClient().from("audit_events").insert({ booking_id: bookingId, event: sent ? "office_emailed" : "office_email_failed", data: {} });
  } catch (e) {
    console.error("Booking alert failed", (e as Error)?.message);
  }
}

/**
 * Sends the customer a copy of their request. Capped per address and overall, because anyone can type any email into
 * the form. Never throws: the booking is already safe.
 */
async function emailCustomer(bookingId: string, r: RequestInput, b: Parameters<typeof customerReceipt>[0]): Promise<boolean> {
  try {
    if (!(await emailReady())) return false;
    const sb = adminClient();
    const ago = (hours: number) => new Date(Date.now() - hours * 36e5).toISOString();
    const [same, all] = await Promise.all([
      sb.from("customers").select("id", { count: "exact", head: true }).eq("email", r.contact.email).gte("created_at", ago(24)),
      sb.from("audit_events").select("id", { count: "exact", head: true }).eq("event", "customer_emailed").gte("created_at", ago(1)),
    ]);
    // If a count can't be read, don't send: the office still gets its alert.
    const allowed = same.count != null && all.count != null && same.count <= 3 && all.count < 30;
    const sent = allowed && await sendEmail({ to: r.contact.email, ...customerReceipt(b, r, await getSite()) });
    await sb.from("audit_events").insert({ booking_id: bookingId, event: sent ? "customer_emailed" : allowed ? "customer_email_failed" : "customer_email_skipped", data: {} });
    return sent;
  } catch (e) {
    console.error("Customer email failed", (e as Error)?.message);
    return false;
  }
}
