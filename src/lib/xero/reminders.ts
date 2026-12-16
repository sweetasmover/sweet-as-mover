import "server-only";
import { balanceReminder } from "@/lib/bookingEmails";
import { todayNZ } from "@/lib/dates";
import { OFFICE_EMAIL, SITE_URL, sendEmail } from "@/lib/email";
import { getSite } from "@/lib/getSite";
import { reminderAlert } from "@/lib/officeAlert";
import { adminClient } from "@/lib/supabase/admin";
import { XeroError } from "./client";
import { checkPayments, loadBooking, log, type LoadedBooking } from "./invoices";
import type { BookingInvoice } from "./invoice";
import { reminderDue } from "./reminder";

const CLOSED = ["cancelled", "expired"];
export const daysLate = (due: string, today: string) => Math.max(0, Math.round((Date.parse(today) - Date.parse(due)) / 86_400_000));
const nzDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(new Date(iso));

export type WaitingReminder = { id: string; stage: number; booking: LoadedBooking; invoice: BookingInvoice };
/** Reminders the office still has to decide on. Anything paid or cancelled since is left out. */
export async function loadWaiting(): Promise<WaitingReminder[]> {
  const { data } = await adminClient().from("invoice_reminders").select("id, days_overdue, booking_invoices!inner(id, booking_id, status)")
    .eq("status", "pending").eq("booking_invoices.status", "open").order("created_at").limit(50);
  const rows = (data ?? []) as unknown as { id: string; days_overdue: number; booking_invoices: { id: string; booking_id: string } }[];
  const all = await Promise.all(rows.map(async (r) => {
    const booking = await loadBooking(r.booking_invoices.booking_id);
    return { id: r.id, stage: r.days_overdue, booking, invoice: booking.invoices.find((i) => i.id === r.booking_invoices.id)! };
  }));
  return all.filter((r) => r.invoice && !CLOSED.includes(r.booking.status));
}

/** Prepares reminders for overdue balances and tells the office. Never contacts a customer. */
export async function prepareReminders(): Promise<number> {
  const sb = adminClient();
  const today = todayNZ();
  const { data } = await sb.from("booking_invoices").select("id, due_date, bookings!inner(status), invoice_reminders(days_overdue, decided_at)")
    .eq("kind", "balance").eq("status", "open").lt("due_date", today).limit(400);
  let made = 0;
  for (const i of (data ?? []) as unknown as { id: string; due_date: string; bookings: { status: string }; invoice_reminders: { days_overdue: number; decided_at: string | null }[] }[]) {
    if (CLOSED.includes(i.bookings.status)) continue;
    const stage = reminderDue(i.due_date, today, i.invoice_reminders.map((r) => ({ days_overdue: r.days_overdue, decidedOn: r.decided_at ? nzDay(r.decided_at) : null })));
    if (!stage) continue;
    const { error } = await sb.from("invoice_reminders").insert({ invoice_id: i.id, days_overdue: stage });
    if (!error) made++; // a clash means another run just prepared it
  }
  // Claim the ones the office hasn't been told about, so two runs never send the same alert.
  const waiting = await loadWaiting();
  if (!waiting.length) return made;
  const { data: fresh } = await sb.from("invoice_reminders").update({ notified_at: new Date().toISOString() }).in("id", waiting.map((w) => w.id)).is("notified_at", null).select("id");
  const ids = new Set((fresh ?? []).map((r) => r.id as string));
  if (!ids.size) return made;
  const sent = await sendEmail({ to: OFFICE_EMAIL, ...reminderAlert(waiting.filter((w) => ids.has(w.id)).map((w) => ({
    name: w.booking.name, number: w.invoice.invoice_number, leftCents: w.invoice.amount_cents - w.invoice.paid_cents, daysLate: daysLate(w.invoice.due_date, today),
  })), SITE_URL) });
  if (!sent) await sb.from("invoice_reminders").update({ notified_at: null }).in("id", [...ids]); // try again next time
  return made;
}

/** Looks at Xero once more, then emails the customer. Stops if they've paid or the amount has changed since it was shown. */
export async function approveReminder(id: string, shownCents: number, note: string, me: { userId: string; name: string }): Promise<void> {
  const sb = adminClient();
  const { data: r } = await sb.from("invoice_reminders").select("invoice_id, status, booking_invoices(booking_id)").eq("id", id).maybeSingle();
  if (!r || r.status !== "pending") throw new XeroError("This reminder has already been dealt with. Refresh the page.");
  const bookingId = (r.booking_invoices as unknown as { booking_id: string }).booking_id;
  await checkPayments(bookingId);
  const b = await loadBooking(bookingId);
  const inv = b.invoices.find((i) => i.id === r.invoice_id);
  if (!inv || inv.status !== "open" || CLOSED.includes(b.status)) throw new XeroError("Nothing was sent: Xero shows this invoice is paid or cancelled. Refresh the page.");
  const leftCents = inv.amount_cents - inv.paid_cents;
  if (leftCents !== shownCents) throw new XeroError("Nothing was sent: the amount left to pay has changed. Refresh the page and check it again.");
  if (!b.email) throw new XeroError("This booking has no customer email.");
  const { data: claimed } = await sb.from("invoice_reminders").update({ status: "sent", decided_at: new Date().toISOString(), decided_by: me.userId }).eq("id", id).eq("status", "pending").select("id");
  if (!claimed?.length) throw new XeroError("Someone else just dealt with this reminder. Refresh the page.");
  const sent = await sendEmail({ to: b.email, ...balanceReminder(b.name, b.facts, { leftCents, paidCents: inv.paid_cents, dueDate: inv.due_date, number: inv.invoice_number, url: inv.online_url, note }, await getSite()) });
  if (!sent) {
    await sb.from("invoice_reminders").update({ status: "pending", decided_at: null, decided_by: null }).eq("id", id);
    throw new XeroError("The email didn't send. Try again, or contact the customer.");
  }
  await log(b.id, "payment_reminder_emailed", { number: inv.invoice_number, by: me.name }, me.userId);
}

export async function skipReminder(id: string, me: { userId: string }): Promise<void> {
  await adminClient().from("invoice_reminders").update({ status: "skipped", decided_at: new Date().toISOString(), decided_by: me.userId }).eq("id", id).eq("status", "pending");
}
