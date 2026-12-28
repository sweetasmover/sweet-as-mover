import "server-only";
import { randomBytes } from "node:crypto";
import { todayNZ } from "../dates";
import { SITE_URL } from "../email";
import { phoneHref } from "../siteConfig";
import { adminClient } from "../supabase/admin";
import { userClient } from "../supabase/server";
import type { BookingForQuote, Fleet } from "./prefill";
import { customerOffer, requestedText, type CustomerOffer } from "./present";
import type { QuoteGeneral, QuoteInput, QuoteTemplate } from "./schema";

export type OfferRow = {
  id: string; booking_id: string; option_no: number; version: number; status: string; kind: string; title: string; template_id: string | null;
  input: QuoteInput; offer: CustomerOffer | null; total_cents: number | null; hourly: boolean; deposit_cents: number | null; valid_until: string | null; token: string | null;
  created_by_name: string | null; created_at: string; updated_at: string; sent_by_name: string | null; sent_at: string | null; sent_via: string | null; last_sent_at: string | null; send_count: number;
  viewed_at: string | null; responded_at: string | null; response_via: string | null; response_name: string | null; response_note: string | null; terms_version: string | null;
};

export const quoteUrl = (token: string) => `${SITE_URL.replace(/\/$/, "")}/quotation/${token}`;
export const newToken = () => randomBytes(24).toString("base64url");
export const addDays = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

const COLUMNS = "id, reference, service, status, is_test, move_date, start_time, date_flexible, details, volume_m3, notes, high_value_items, customers(full_name, email, phone), booking_stops(position, kind, address, property_type, stairs, lift, flags), booking_items(name, quantity), quote_versions(version, total_cents, kind)";
/** The booking as the builder needs it. Read as the signed-in person, so row level security applies. */
export async function loadBookingForQuote(by: { reference: string } | { id: string }): Promise<BookingForQuote | null> {
  const sb = await userClient();
  const q = sb.from("bookings").select(COLUMNS);
  const { data: b } = await ("id" in by ? q.eq("id", by.id) : q.eq("reference", by.reference)).maybeSingle();
  if (!b) return null;
  const c = b.customers as unknown as BookingForQuote["customer"] | null;
  const last = [...(b.quote_versions as { version: number; total_cents: number | null; kind: string }[])].sort((x, y) => y.version - x.version)[0];
  return {
    ...b, details: (b.details ?? {}) as Record<string, unknown>, volume_m3: b.volume_m3 == null ? null : Number(b.volume_m3),
    customer: { full_name: c?.full_name ?? "", email: c?.email ?? "", phone: c?.phone ?? "" },
    stops: [...(b.booking_stops as (BookingForQuote["stops"][number] & { position: number })[])].sort((x, y) => x.position - y.position),
    items: b.booking_items as BookingForQuote["items"],
    price: { cents: last?.total_cents ?? null, provisional: last?.kind === "fixed_provisional" },
  } as BookingForQuote;
}
export async function loadFleet(): Promise<Fleet[]> {
  const { data } = await (await userClient()).from("vehicles").select("id, name, vehicle_type, capacity_m3, tail_lift, equipment").eq("active", true).order("name");
  return (data ?? []) as Fleet[];
}
export async function loadTemplates(all = false): Promise<QuoteTemplate[]> {
  const q = (await userClient()).from("quote_templates").select("id, name, kind, content, is_default, active, sort, updated_at").order("sort").order("name");
  const { data } = await (all ? q : q.eq("active", true));
  return (data ?? []) as QuoteTemplate[];
}
export async function loadOffers(bookingId: string): Promise<OfferRow[]> {
  const { data } = await (await userClient()).from("quote_offers").select("*").eq("booking_id", bookingId).order("option_no").order("version", { ascending: false });
  return (data ?? []) as OfferRow[];
}
export async function loadOffer(id: string): Promise<OfferRow | null> {
  const { data } = await (await userClient()).from("quote_offers").select("*").eq("id", id).maybeSingle();
  return data as OfferRow | null;
}

/** Builds the customer's copy from what staff chose. */
export function buildOffer(i: QuoteInput, b: BookingForQuote, g: QuoteGeneral, me: { name: string }): CustomerOffer {
  const today = todayNZ();
  return customerOffer(i, {
    reference: b.reference, customerName: b.customer.full_name, requested: requestedText(b), staffName: i.sender || me.name,
    paymentInstructions: g.paymentInstructions, validUntil: addDays(today, i.validDays), sentOn: today,
  });
}

export type PublicOffer = { row: OfferRow & { offer: CustomerOffer; token: string }; siblings: (OfferRow & { offer: CustomerOffer; token: string })[]; bookingStatus: string; isTest: boolean; invoiceUrl: string | null };
/** Looks a quote up by the secret in its link. Used without signing in, so it returns nothing for anything but an exact match. */
export async function offerByToken(token: string): Promise<PublicOffer | null> {
  if (!/^[\w-]{32}$/.test(token)) return null;
  const sb = adminClient();
  const { data: row } = await sb.from("quote_offers").select("*").eq("token", token).maybeSingle();
  if (!row) return null;
  const [{ data: all }, { data: b }] = await Promise.all([
    sb.from("quote_offers").select("*").eq("booking_id", row.booking_id).not("token", "is", null).order("option_no"),
    sb.from("bookings").select("status, is_test, booking_invoices(kind, status, online_url)").eq("id", row.booking_id).single(),
  ]);
  const inv = ((b?.booking_invoices ?? []) as { kind: string; status: string; online_url: string | null }[]).find((i) => i.status === "open" && i.kind !== "balance" && i.online_url);
  return { row: row as PublicOffer["row"], siblings: ((all ?? []) as PublicOffer["siblings"]).filter((o) => o.id !== row.id), bookingStatus: b?.status ?? "cancelled", isTest: !!b?.is_test, invoiceUrl: inv?.online_url ?? null };
}

/** A link that opens the phone's own message app with the text ready. The website itself never sends a text. */
export const smsFor = (template: string, name: string, phone: string, url: string) => {
  const text = template.replaceAll("{name}", name || "there").replaceAll("{link}", url);
  return `${phoneHref(phone).replace("tel:", "sms:")}?&body=${encodeURIComponent(text)}`;
};
