import "server-only";
import { adminClient } from "@/lib/supabase/admin";
import { bookingConfirmed, invoiceEmail } from "@/lib/bookingEmails";
import { todayNZ } from "@/lib/dates";
import { SITE_URL, sendEmail } from "@/lib/email";
import { getSite } from "@/lib/getSite";
import { scheduleCalendarSync } from "@/lib/google/calendar";
import { XeroError, getXeroLink, hasXeroConfig, noteXeroError, xero } from "./client";
import { agreedFrom, describe, invoiceRef, type BookingInvoice, type InvoiceFacts, type InvoiceKind, type InvoiceTemplate } from "./invoice";

type Actor = { userId: string; name: string };
type XInvoice = { InvoiceID: string; InvoiceNumber?: string; Reference?: string; Status: string; Total?: number; AmountDue?: number; AmountPaid?: number; AmountCredited?: number };
type XContact = { ContactID: string; Name: string; EmailAddress?: string; ContactStatus?: string };
const LIVE = (i: BookingInvoice) => i.status !== "void" && i.status !== "creating";
const toCents = (n?: number) => Math.round((n ?? 0) * 100);

export const log = async (bookingId: string, event: string, data: Record<string, unknown> = {}, actor?: string) => {
  await adminClient().from("audit_events").insert({ booking_id: bookingId, event, data, ...(actor ? { actor } : {}) });
};

export type LoadedBooking = { id: string; reference: string; status: string; isTest: boolean; name: string; email: string; facts: InvoiceFacts; invoices: BookingInvoice[] };
export async function loadBooking(id: string): Promise<LoadedBooking> {
  const { data: b } = await adminClient().from("bookings")
    .select("id, reference, status, is_test, service, details, move_date, start_time, customers(full_name, email, phone), booking_stops(position, kind, address), quote_versions(version, total_cents, deposit_cents, inputs), booking_invoices(*)")
    .eq("id", id).maybeSingle();
  if (!b) throw new XeroError("That booking wasn't found.");
  const customer = b.customers as unknown as { full_name: string; email: string; phone: string } | null;
  const invoices = (b.booking_invoices ?? []) as BookingInvoice[];
  const quote = [...(b.quote_versions as { version: number; total_cents: number | null; deposit_cents: number | null; inputs: unknown }[])].sort((x, y) => y.version - x.version)[0];
  return {
    id: b.id, reference: b.reference, status: b.status, isTest: b.is_test, name: customer?.full_name ?? "", email: customer?.email ?? "", invoices,
    facts: {
      reference: b.reference, service: b.service, details: (b.details ?? {}) as Record<string, unknown>, phone: customer?.phone ?? "", moveDate: b.move_date, startTime: b.start_time,
      stops: [...(b.booking_stops as { position: number; kind: string; address: string }[])].sort((x, y) => x.position - y.position),
      totalCents: quote?.total_cents ?? null, agreed: agreedFrom(quote), invoicedCents: invoices.filter(LIVE).reduce((n, i) => n + i.amount_cents, 0),
    },
  };
}

/** Emails the customer that they're booked in, and notes the result on the booking. */
export async function emailConfirmed(bookingId: string): Promise<boolean> {
  const b = await loadBooking(bookingId);
  const paid = b.invoices.filter(LIVE).reduce((n, i) => n + i.paid_cents, 0);
  const sent = !!b.email && await sendEmail({ to: b.email, ...bookingConfirmed(b.name, b.facts, paid, await getSite()) });
  await log(bookingId, sent ? "confirmation_emailed" : "confirmation_email_failed");
  return sent;
}

const quoted = (s: string) => `"${s.replace(/["\\]/g, "")}"`;
/** Uses the customer's existing Xero contact when the email matches. Never joins two people who only share a name. */
async function contactFor(b: LoadedBooking, key: string): Promise<string> {
  const find = async (field: string, value: string) =>
    ((await xero<{ Contacts?: XContact[] }>("GET", `/Contacts?where=${encodeURIComponent(`${field}=${quoted(value)}`)}`)).Contacts ?? []);
  const known = (await find("EmailAddress", b.email)).find((c) => c.ContactStatus === "ACTIVE");
  if (known) return known.ContactID;
  const name = b.name.replace(/["\\\s]+/g, " ").trim().slice(0, 150) || b.email;
  const taken = (await find("Name", name)).length > 0;
  const [first, ...rest] = name.split(" ");
  const made = await xero<{ Contacts: XContact[] }>("PUT", "/Contacts", {
    Contacts: [{ Name: taken ? `${name} (${b.email})` : name, FirstName: first, LastName: rest.join(" ") || undefined, EmailAddress: b.email, Phones: b.facts.phone ? [{ PhoneType: "MOBILE", PhoneNumber: b.facts.phone.slice(0, 50) }] : undefined }],
  }, `${key}-contact`);
  return made.Contacts[0].ContactID;
}

/**
 * Creates the invoice in Xero and records it. A test booking only ever makes a draft. If an earlier try reached Xero but
 * its answer was lost, the invoice is found again by its reference rather than made twice.
 */
export async function createInvoice(b: LoadedBooking, t: InvoiceTemplate, o: { kind: InvoiceKind; amountCents: number; dueDate: string }, me: Actor): Promise<BookingInvoice> {
  if (!b.email) throw new XeroError("This booking has no customer email.");
  const sb = adminClient();
  // A try that stopped halfway (older than two minutes) no longer blocks a new one.
  await sb.from("booking_invoices").delete().eq("booking_id", b.id).eq("status", "creating").lt("created_at", new Date(Date.now() - 120_000).toISOString());
  const { data: row, error } = await sb.from("booking_invoices")
    .insert({ booking_id: b.id, kind: o.kind, amount_cents: o.amountCents, due_date: o.dueDate, template_name: t.name, created_by: me.userId }).select("*").single();
  if (error || !row) throw new XeroError(error?.code === "23505" ? "There's already an invoice like this for the booking. Cancel it first to make a new one." : "Couldn't save the invoice. Nothing was sent.");
  try {
    const link = await getXeroLink();
    const reference = invoiceRef(b.reference, o.kind);
    const found = ((await xero<{ Invoices?: XInvoice[] }>("GET", `/Invoices?searchTerm=${encodeURIComponent(reference)}&page=1`)).Invoices ?? [])
      .find((i) => i.Reference === reference && !["VOIDED", "DELETED"].includes(i.Status));
    if (found && toCents(found.Total) !== o.amountCents) throw new XeroError(`Xero already has ${found.InvoiceNumber ?? "an invoice"} for this booking with a different amount. Check it in Xero first.`);
    const inv = found ?? (await xero<{ Invoices: XInvoice[] }>("PUT", "/Invoices", {
      Invoices: [{
        Type: "ACCREC", Contact: { ContactID: await contactFor(b, row.id) }, Date: todayNZ(), DueDate: o.dueDate, LineAmountTypes: "Inclusive", Reference: reference,
        Url: `${SITE_URL}/admin/bookings/${encodeURIComponent(b.reference)}`, Status: b.isTest ? "DRAFT" : "AUTHORISED", ...(t.branding_theme_id ? { BrandingThemeID: t.branding_theme_id } : {}),
        LineItems: [{ Description: describe({ ...t, kind: o.kind }, b.facts, o.amountCents), Quantity: 1, UnitAmount: o.amountCents / 100, AccountCode: link?.sales_account_code }],
      }],
    }, `${row.id}-invoice`)).Invoices[0];
    let url: string | null = null;
    if (inv.Status !== "DRAFT") {
      // The link is a nice-to-have: the invoice is already made, so a failure here must not look like one.
      url = await xero<{ OnlineInvoices?: { OnlineInvoiceUrl?: string }[] }>("GET", `/Invoices/${inv.InvoiceID}/OnlineInvoice`)
        .then((r) => r.OnlineInvoices?.[0]?.OnlineInvoiceUrl ?? null).catch(() => null);
    }
    const saved = { status: inv.Status === "DRAFT" ? "draft" : "open", xero_invoice_id: inv.InvoiceID, invoice_number: inv.InvoiceNumber || null, online_url: url?.startsWith("https://") ? url : null } as const;
    const { error: saveError } = await sb.from("booking_invoices").update(saved).eq("id", row.id);
    if (saveError) throw new XeroError(`Xero made ${inv.InvoiceNumber ?? "the invoice"}, but it couldn't be saved here. Try again to link it.`);
    await noteXeroError(null);
    await log(b.id, "invoice_created", { by: me.name, number: saved.invoice_number, amountCents: o.amountCents, kind: o.kind }, me.userId);
    return { ...(row as BookingInvoice), ...saved };
  } catch (e) {
    await sb.from("booking_invoices").delete().eq("id", row.id).eq("status", "creating");
    throw e;
  }
}

export async function emailInvoice(b: LoadedBooking, inv: BookingInvoice, note: string): Promise<boolean> {
  const facts = { ...b.facts };
  const sent = await sendEmail({ to: b.email, ...invoiceEmail(b.name, facts, { kind: inv.kind, amountCents: inv.amount_cents, dueDate: inv.due_date, number: inv.invoice_number, url: inv.online_url, note }, await getSite()) });
  await log(b.id, sent ? "invoice_emailed" : "invoice_email_failed", { number: inv.invoice_number });
  if (sent && inv.status === "open" && inv.xero_invoice_id) {
    await xero("POST", `/Invoices/${inv.xero_invoice_id}`, { InvoiceID: inv.xero_invoice_id, SentToContact: true }).catch(() => {});
  }
  return sent;
}

/** Cancels an unpaid invoice in Xero (void, or delete for a draft). Xero refuses if money has been recorded against it. */
export async function cancelInvoice(inv: BookingInvoice, me: Actor) {
  if (inv.xero_invoice_id) {
    const { Invoices } = await xero<{ Invoices: XInvoice[] }>("GET", `/Invoices/${inv.xero_invoice_id}`);
    const now = Invoices[0];
    if (!["VOIDED", "DELETED"].includes(now.Status)) {
      if (now.Status === "PAID" || toCents(now.AmountPaid) > 0) throw new XeroError("This invoice has a payment on it, so it can't be cancelled here. Sort it out in Xero.");
      await xero("POST", `/Invoices/${inv.xero_invoice_id}`, { InvoiceID: inv.xero_invoice_id, Status: now.Status === "AUTHORISED" ? "VOIDED" : "DELETED" });
    }
  }
  await adminClient().from("booking_invoices").update({ status: "void" }).eq("id", inv.id);
  await log(inv.booking_id, "invoice_cancelled", { by: me.name, number: inv.invoice_number }, me.userId);
}

/**
 * Reads unpaid invoices from Xero. When an up-front invoice is fully paid, its booking is confirmed and the customer
 * told, once: only the update that moves the booking out of "held" goes on to send the email.
 */
export async function checkPayments(bookingId?: string): Promise<{ checked: number; paid: number }> {
  if (!hasXeroConfig() || !(await getXeroLink())) return { checked: 0, paid: 0 };
  const sb = adminClient();
  let q = sb.from("booking_invoices").select("*").in("status", ["open", "draft"]).not("xero_invoice_id", "is", null).order("created_at").limit(400);
  if (bookingId) q = q.eq("booking_id", bookingId);
  const rows = ((await q).data ?? []) as BookingInvoice[];
  let paid = 0;
  for (let i = 0; i < rows.length; i += 40) {
    const part = rows.slice(i, i + 40);
    const res = await xero<{ Invoices?: XInvoice[] }>("GET", `/Invoices?IDs=${part.map((r) => r.xero_invoice_id).join(",")}&page=1&pageSize=100`);
    const byId = new Map((res.Invoices ?? []).map((x) => [x.InvoiceID.toLowerCase(), x]));
    for (const r of part) {
      const x = byId.get(r.xero_invoice_id!.toLowerCase());
      if (!x) continue;
      const status = x.Status === "PAID" ? "paid" : ["VOIDED", "DELETED"].includes(x.Status) ? "void" : x.Status === "AUTHORISED" ? "open" : "draft";
      const paidCents = toCents(x.AmountPaid) + toCents(x.AmountCredited);
      // Changes made in Xero (amount, number) win, so SAM Office always matches the books.
      const { data: moved } = await sb.from("booking_invoices").update({
        status, paid_cents: paidCents, invoice_number: x.InvoiceNumber || r.invoice_number, ...(toCents(x.Total) > 0 ? { amount_cents: toCents(x.Total) } : {}),
        ...(status === "paid" ? { paid_at: new Date().toISOString() } : {}),
      }).eq("id", r.id).in("status", ["open", "draft"]).select("id");
      if (status !== "paid" || !moved?.length) continue;
      // Settled by a credit note rather than money: leave the booking for the office to decide.
      const byCredit = toCents(x.AmountPaid) === 0;
      paid++;
      await log(r.booking_id, byCredit ? "invoice_credited" : "invoice_paid", { number: x.InvoiceNumber ?? null });
      if (byCredit || r.kind === "balance") continue;
      const { data: confirmed } = await sb.from("bookings").update({ status: "confirmed", hold_expires_at: null }).eq("id", r.booking_id).eq("status", "held").select("id");
      if (!confirmed?.length) continue;
      await log(r.booking_id, "status_changed", { from: "held", to: "confirmed", by: "Xero payment" });
      scheduleCalendarSync(r.booking_id);
      await emailConfirmed(r.booking_id);
    }
  }
  if (!bookingId) await sb.from("xero_link").update({ last_checked_at: new Date().toISOString(), last_error: null }).eq("id", 1);
  return { checked: rows.length, paid };
}

/** Called when someone opens SAM Office: looks at Xero at most every ten minutes. Never throws. */
export async function checkPaymentsIfDue() {
  try {
    if (!hasXeroConfig()) return;
    const due = new Date(Date.now() - 600_000).toISOString();
    const { data } = await adminClient().from("xero_link").update({ last_checked_at: new Date().toISOString() }).eq("id", 1)
      .or(`last_checked_at.is.null,last_checked_at.lt.${due}`).select("id");
    if (data?.length) await checkPayments();
  } catch (e) { console.error("Xero payment check failed", (e as Error).message); }
}
