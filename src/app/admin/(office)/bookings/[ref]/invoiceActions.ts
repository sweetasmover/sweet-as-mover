"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { todayNZ } from "@/lib/dates";
import { scheduleCalendarSync } from "@/lib/google/calendar";
import { adminClient } from "@/lib/supabase/admin";
import { XeroError } from "@/lib/xero/client";
import type { BookingInvoice, InvoiceTemplate } from "@/lib/xero/invoice";
import { cancelInvoice, checkPayments, createInvoice, emailConfirmed, emailInvoice, loadBooking, log } from "@/lib/xero/invoices";

export type FormState = { error?: string };
const CONFIRMABLE = ["request", "needs_review", "quoted", "held"];
const INVOICEABLE = ["confirmed", "in_progress", "completed"];
const id = (f: FormData, k = "id") => z.string().uuid().parse(f.get(k));
const path = (reference: string, x: string) => `/admin/bookings/${encodeURIComponent(reference)}?x=${x}`;
const explain = (e: unknown) => {
  if (e instanceof XeroError) return e.message;
  console.error("Booking invoice action failed", (e as Error).message);
  return "Something went wrong. Refresh the page to see what was saved before trying again.";
};

async function readInvoice(f: FormData) {
  const p = z.object({
    template: z.string().uuid(), amount: z.coerce.number().positive().max(100000), due: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), note: z.string().trim().max(600),
  }).safeParse({ template: f.get("template"), amount: f.get("amount"), due: f.get("due"), note: f.get("note") ?? "" });
  if (!p.success) throw new XeroError("Check the amount and the due date.");
  if (p.data.due < todayNZ()) throw new XeroError("The due date has already passed.");
  const { data: t } = await adminClient().from("invoice_templates").select("*").eq("id", p.data.template).eq("active", true).maybeSingle();
  if (!t) throw new XeroError("That invoice template no longer exists. Refresh the page.");
  return { t: t as InvoiceTemplate, amountCents: Math.round(p.data.amount * 100), due: p.data.due, note: p.data.note };
}

/** Confirms the booking straight away, or sends an up-front invoice and holds the date until it's paid. */
export async function confirmBooking(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireOffice();
  const bookingId = id(f);
  const wantsEmail = f.get("email") === "on";
  let to: string;
  try {
    const b = await loadBooking(bookingId);
    if (!CONFIRMABLE.includes(b.status)) throw new XeroError("This booking has already been confirmed or closed. Refresh the page.");
    if (!b.facts.moveDate) throw new XeroError("Set the moving date first.");
    const sb = adminClient();
    if (!f.get("template")) {
      const { data } = await sb.from("bookings").update({ status: "confirmed", hold_expires_at: null }).eq("id", b.id).eq("status", b.status).select("id");
      if (!data?.length) throw new XeroError("Someone else just changed this booking. Refresh the page.");
      await log(b.id, "status_changed", { from: b.status, to: "confirmed", by: me.name }, me.userId);
      scheduleCalendarSync(b.id);
      to = path(b.reference, !wantsEmail ? "confirmed" : (await emailConfirmed(b.id)) ? "confirmed_sent" : "confirmed_unsent");
    } else {
      const i = await readInvoice(f);
      if (i.t.kind === "balance") throw new XeroError("Use a deposit or full payment template to confirm a booking.");
      const inv = await createInvoice(b, i.t, { kind: i.t.kind, amountCents: i.amountCents, dueDate: i.due }, me);
      // Held until noon UTC the day after it's due, which is the end of that day in New Zealand.
      await sb.from("bookings").update({ status: "held", hold_expires_at: `${i.due}T12:00:00Z` }).eq("id", b.id).in("status", CONFIRMABLE);
      await log(b.id, "status_changed", { from: b.status, to: "held", by: me.name }, me.userId);
      scheduleCalendarSync(b.id);
      to = path(b.reference, !wantsEmail ? "invoiced" : (await emailInvoice(b, inv, i.note)) ? "invoiced_sent" : "invoiced_unsent");
    }
  } catch (e) { return { error: explain(e) }; }
  redirect(to);
}

/** An invoice for a booking that's already confirmed, usually the balance. The booking's status doesn't change. */
export async function sendInvoice(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireOffice();
  const bookingId = id(f);
  let to: string;
  try {
    const b = await loadBooking(bookingId);
    if (!INVOICEABLE.includes(b.status)) throw new XeroError("This booking isn't confirmed. Refresh the page.");
    const i = await readInvoice(f);
    const inv = await createInvoice(b, i.t, { kind: i.t.kind, amountCents: i.amountCents, dueDate: i.due }, me);
    to = path(b.reference, f.get("email") !== "on" ? "invoiced" : (await emailInvoice(b, inv, i.note)) ? "invoiced_sent" : "invoiced_unsent");
  } catch (e) { return { error: explain(e) }; }
  redirect(to);
}

/** The buttons beside each invoice: email it again, cancel it, or look for a payment. */
export async function invoiceButton(_: FormState, f: FormData): Promise<FormState> {
  const me = await requireOffice();
  const action = z.enum(["resend", "cancel", "check"]).parse(f.get("do"));
  const bookingId = id(f);
  let to: string;
  try {
    const b = await loadBooking(bookingId);
    if (action === "check") {
      const r = await checkPayments(b.id);
      to = path(b.reference, r.paid ? "paid" : "unpaid");
    } else {
      const inv = b.invoices.find((i: BookingInvoice) => i.id === f.get("invoice"));
      if (!inv || !["open", "draft"].includes(inv.status)) throw new XeroError("That invoice has changed. Refresh the page.");
      if (action === "cancel") { await cancelInvoice(inv, me); to = path(b.reference, "cancelled"); }
      else to = path(b.reference, (await emailInvoice(b, inv, "")) ? "resent" : "invoiced_unsent");
    }
  } catch (e) { return { error: explain(e) }; }
  redirect(to);
}
