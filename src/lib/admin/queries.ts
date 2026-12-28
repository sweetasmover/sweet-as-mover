import "server-only";
import { userClient } from "@/lib/supabase/server";
import { nzLocalToIso } from "./nzTime";
import { addDays, type OvReservation } from "./overview";
import { bookingQuoteStatus } from "@/lib/quotes/catalogue";
import type { ListBooking } from "@/components/admin/BookingsView";

export const BOOKING_LIST_COLUMNS =
  "id, reference, service, status, is_test, move_date, start_time, created_at, hold_expires_at, customers(full_name, phone, email), quote_versions(version, total_cents, kind), booking_stops(position, kind, address)";

export async function loadBookings(limit = 500): Promise<ListBooking[]> {
  const sb = await userClient();
  const { data, error } = await sb.from("bookings").select(BOOKING_LIST_COLUMNS).order("created_at", { ascending: false }).limit(limit);
  if (error) throw new Error("Couldn't load bookings");
  return (data ?? []) as unknown as ListBooking[];
}

/** Where each booking's quotation is up to. Loaded on its own, so the bookings still show if quotations can't be read. */
export async function loadQuoteStatuses(today: string): Promise<Record<string, string>> {
  const { data } = await (await userClient()).from("quote_offers").select("booking_id, status, valid_until").order("created_at", { ascending: false }).limit(2000);
  const by: Record<string, { status: string; valid_until: string | null }[]> = {};
  for (const o of data ?? []) (by[o.booking_id] ??= []).push(o);
  return Object.fromEntries(Object.entries(by).map(([id, list]) => [id, bookingQuoteStatus(list, today)]).filter(([, s]) => s !== "needed"));
}

export async function loadJobReservations(fromDate: string, days: number): Promise<OvReservation[]> {
  const sb = await userClient();
  const { data } = await sb.from("reservations").select("booking_id, kind, vehicles(name), staff(full_name)")
    .is("released_at", null).eq("kind", "job")
    .overlaps("during", `[${nzLocalToIso(`${fromDate}T00:00`)},${nzLocalToIso(`${addDays(fromDate, days)}T00:00`)})`);
  return (data ?? []) as unknown as OvReservation[];
}

export async function countNeedsAction(): Promise<number> {
  const sb = await userClient();
  const { count } = await sb.from("bookings").select("id", { count: "exact", head: true }).in("status", ["request", "needs_review"]);
  return count ?? 0;
}

export async function countPartnerApplications(): Promise<number> {
  const sb = await userClient();
  const { count } = await sb.from("partners").select("id", { count: "exact", head: true }).in("status", ["submitted", "under_review"]);
  return count ?? 0;
}

export async function countNewMessages(): Promise<number> {
  const sb = await userClient();
  const { count } = await sb.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "new");
  return count ?? 0;
}

/** Balance reminders waiting for the office to approve or skip. */
export async function countReminders(): Promise<number> {
  const sb = await userClient();
  const { count } = await sb.from("invoice_reminders").select("id, booking_invoices!inner(status, bookings!inner(status))", { count: "exact", head: true })
    .eq("status", "pending").eq("booking_invoices.status", "open").not("booking_invoices.bookings.status", "in", "(cancelled,expired)");
  return count ?? 0;
}
