// What goes on a Xero invoice. Pure (no network), shared by the booking page preview and the server.
import { formatNZDate } from "../dates";
import { formatNZD } from "../settings";

export type InvoiceKind = "deposit" | "full" | "balance";
export type InvoiceTemplate = {
  id: string; name: string; kind: InvoiceKind; percent: number; due_days: number; description: string; email_note: string;
  branding_theme_id: string | null; active: boolean; sort: number; use_for: string | null;
};
export type BookingInvoice = {
  id: string; booking_id: string; kind: InvoiceKind; status: "creating" | "draft" | "open" | "paid" | "void"; amount_cents: number; paid_cents: number;
  due_date: string; template_name: string | null; xero_invoice_id: string | null; invoice_number: string | null; online_url: string | null; created_at: string;
};
export type InvoiceFacts = {
  reference: string; service: string; details: Record<string, unknown>; phone: string; moveDate: string | null; startTime: string | null;
  stops: { kind: string; address: string }[]; totalCents: number | null; invoicedCents: number;
  /** From a quotation the customer accepted: what it covers, whether it's by the hour, and the deposit agreed on it. */
  agreed?: { includes: string; hourly: boolean; depositCents: number | null } | null;
};
/** The accepted quotation behind the booking's current price, if there is one. */
export function agreedFrom(q: { inputs?: unknown; deposit_cents?: number | null } | undefined): InvoiceFacts["agreed"] {
  const i = (q?.inputs ?? {}) as { quoteOffer?: string; includes?: string; hourly?: boolean };
  return i.quoteOffer && i.includes ? { includes: i.includes, hourly: !!i.hourly, depositCents: q?.deposit_cents ?? null } : null;
}

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Due so many days from today, but money up front is never due after moving day. */
export function dueDate(t: Pick<InvoiceTemplate, "kind" | "due_days">, today: string, moveDate: string | null): string {
  const due = addDays(today, t.due_days);
  if (t.kind === "balance" || !moveDate || moveDate >= due) return due;
  return moveDate > today ? moveDate : today;
}

/** Null when there is no price yet, or nothing is left to invoice. */
export function amountFor(t: Pick<InvoiceTemplate, "kind" | "percent">, totalCents: number | null, invoicedCents: number, agreedDeposit?: number | null): number | null {
  if (t.kind === "deposit" && agreedDeposit) return agreedDeposit;
  if (totalCents == null) return null;
  const cents = t.kind === "deposit" ? Math.round((totalCents * t.percent) / 100) : totalCents - invoicedCents;
  return cents > 0 ? cents : null;
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
export const serviceText = (service: string) => (service === "helpers" ? "Moving helper hire" : "Furniture moving service");
export function includesText(service: string, d: Record<string, unknown>): string {
  const packing = d.packing ? "\nPacking" : "";
  if (service === "helpers") return `${plural(Number(d.helpers ?? 1), "helper")} for about ${plural(Number(d.hours ?? 1), "hour")}${packing}`;
  if (service === "hourly") return `Truck and ${plural(Number(d.movers ?? 2), "mover")}, about ${plural(Number(d.hours ?? 1), "hour")}${packing}`;
  return "Truck and 2 movers";
}
const STOP = { pickup: "Collection address", dropoff: "Delivery address", job: "Job address" } as Record<string, string>;

export function describe(t: Pick<InvoiceTemplate, "description" | "percent"> & { kind?: InvoiceKind }, f: InvoiceFacts, amountCents?: number): string {
  // The percent shown follows the amount, which may come from the accepted quotation or have been typed in.
  const percent = t.kind === "deposit" && amountCents && f.totalCents ? Math.round((amountCents / f.totalCents) * 1000) / 10 : t.percent;
  const vars: Record<string, string> = {
    percent: String(percent), service: serviceText(f.service), reference: f.reference, includes: f.agreed?.includes ?? includesText(f.service, f.details),
    addresses: f.stops.map((s) => `${STOP[s.kind] ?? "Address"}:\n${s.address.trim()}`).join("\n\n"),
    phone: f.phone, date: f.moveDate ? formatNZDate(f.moveDate) : "To be confirmed", time: f.startTime || "time to be confirmed",
    total: f.totalCents != null ? formatNZD(f.totalCents) : "to be confirmed", invoiced: formatNZD(f.invoicedCents),
  };
  return t.description.replace(/\{(\w+)\}/g, (_, k: string) => vars[k] ?? "").replace(/\n{3,}/g, "\n\n").trim().slice(0, 3900);
}

export const LAST_MINUTE_DAYS = 3;
export const SMALL_JOB_CENTS = 30000;

/** Which deposit option to suggest. The office can always pick another, or none. */
export function suggestFor(b: { service: string; interIsland: boolean; moveDate: string | null; totalCents: number | null; repeat: boolean }, today: string): { useFor: "standard" | "inter_island" | "up_front" | null; why: string } {
  if (b.interIsland) return { useFor: "inter_island", why: "Inter-island move" };
  if (b.repeat) return { useFor: null, why: "Repeat customer" };
  if (b.service === "helpers") return { useFor: "up_front", why: "Helper hire" };
  if (b.moveDate && b.moveDate <= addDays(today, LAST_MINUTE_DAYS)) return { useFor: "up_front", why: "Last-minute job" };
  if (b.totalCents != null && b.totalCents < SMALL_JOB_CENTS) return { useFor: null, why: "Small local job" };
  return { useFor: "standard", why: "Standard move" };
}

export const xeroUrl = (id: string) => `https://go.xero.com/AccountsReceivable/View.aspx?InvoiceID=${encodeURIComponent(id)}`;
export const invoiceRef = (reference: string, kind: InvoiceKind) => `${reference} ${kind === "deposit" ? "Deposit" : kind === "full" ? "Payment" : "Balance"}`;
