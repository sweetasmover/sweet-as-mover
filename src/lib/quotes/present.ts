// The customer's copy of a quote. This is the only thing the quote page, the PDF and the email read, and it's frozen when
// the quote is sent. Anything private (truck names, notes, costs) must never be added here.
import { formatNZDate } from "../dates";
import { hasDelivery, kindLabel } from "./catalogue";
import { coreText, deliveryText, depositText, equipmentText, excluded, extraLines, finalMessage, groupVehicles, included, moveDateText, startText, vehicleLine } from "./message";
import { hoursText, movingHours, priceQuote, type Extra, type PriceLine } from "./price";
import type { QuoteInput } from "./schema";

export type CustomerOffer = {
  reference: string; customerName: string; title: string; kind: string; kindLabel: string;
  message: string; route: { label: string; address: string }[];
  team: string[]; included: string[]; extras: string[]; excluded: string[]; conditions: string[]; equipment: string;
  schedule: [string, string][];
  hourly: boolean; hourlyCents: number | null; lines: PriceLine[]; extraRates: Extra[]; totalCents: number | null; gstCents: number | null; withExtrasCents: number | null;
  priceNotes: string[]; allInclusive: boolean;
  depositCents: number; balanceCents: number | null; deposit: string; validUntil: string; sentOn: string; sender: string; signature: string;
  summary: string; // short text for the invoice, once accepted
  requested: string; // what the customer first asked for, kept apart from what we propose
};
export type OfferContext = { reference: string; customerName: string; requested: string; staffName: string; paymentInstructions: string; validUntil: string; sentOn: string };

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export function customerOffer(i: QuoteInput, ctx: OfferContext): CustomerOffer {
  const q = priceQuote(i), p = i.pricing, labour = i.kind === "labour", hrs = movingHours(i);
  const vehicles = labour || i.kind === "shared_load" ? [] : groupVehicles(i.vehicles).map(vehicleLine);
  const crew = i.movers ? `${i.movers} professional mover${i.movers === 1 ? "" : "s"}` : "";
  const load = labour ? "" : i.load === "shared" ? `Shared-load service${i.reservedM3 ? `, ${i.reservedM3} m³ of truck space reserved` : ""}` : "Dedicated truck service";
  const inc = [coreText(i), ...included(i)].filter(Boolean);
  const start = startText(i.schedule);
  const delivery = hasDelivery(i.kind);
  return {
    reference: ctx.reference, customerName: ctx.customerName, title: i.title, kind: i.kind, kindLabel: kindLabel(i.kind),
    message: finalMessage(i, ctx).text,
    route: [{ label: labour || !i.delivery ? "Address" : "From", address: i.pickup }, { label: "To", address: labour ? "" : i.delivery }].filter((r) => r.address),
    team: [...vehicles, crew, load].filter(Boolean), included: [...new Set(inc)], extras: extraLines(i, q), excluded: excluded(i), conditions: i.conditions.filter(Boolean), equipment: equipmentText(i),
    schedule: ([[delivery ? "Collection" : "Date", moveDateText(i.schedule)], [delivery ? "Collection time" : "Start time", start], ["Estimated delivery", delivery ? deliveryText(i.schedule).replace(" (estimated)", "") : ""]] as [string, string][]).filter(([, v]) => v),
    hourly: q.hourly, hourlyCents: q.hourly ? p.hourlyCents : null, lines: q.lines, extraRates: q.extras, totalCents: q.totalCents, gstCents: q.gstCents, withExtrasCents: q.extras.length ? q.withExtrasCents : null,
    priceNotes: q.hourly ? [
      p.minimumHours ? `Minimum booking: ${hoursText(p.minimumHours)}, then charged in ${p.incrementMinutes}-minute steps.` : `Charged in ${p.incrementMinutes}-minute steps.`,
      p.yardToYard ? "Time is charged from when we leave our yard until we return." : "",
      hrs != null ? "The total is an estimate. The final amount is based on the actual time worked." : "The final amount is based on the actual time worked.",
    ].filter(Boolean) : [],
    allInclusive: q.allInclusive, depositCents: q.depositCents ?? 0, balanceCents: q.balanceCents,
    deposit: depositText(i, q, ctx.paymentInstructions), validUntil: ctx.validUntil, sentOn: ctx.sentOn, sender: ctx.staffName, signature: i.signature,
    summary: [...vehicles, cap(crew), i.load === "shared" && !labour ? load : "", ...inc, ...extraLines(i, q).filter((x) => !/already taken off/.test(x))].filter(Boolean).join("\n"),
    requested: ctx.requested,
  };
}

/** The customer's own request in words, e.g. "Flexible, around Monday 5 January 2027, 9:00 am". */
export function requestedText(b: { move_date: string | null; start_time: string | null; date_flexible: boolean; details: Record<string, unknown> }): string {
  const mode = String(b.details.dateMode ?? (b.date_flexible ? "flexible" : "specific"));
  const to = typeof b.details.dateTo === "string" ? b.details.dateTo : "";
  const day = !b.move_date ? "" : mode === "between" && to ? `Any day ${formatNZDate(b.move_date)} to ${formatNZDate(to)}` : mode === "flexible" ? `Flexible, around ${formatNZDate(b.move_date)}` : formatNZDate(b.move_date);
  return [mode === "asap" ? `As soon as possible${day ? ` (now ${day})` : ""}` : day || "No date given", b.start_time].filter(Boolean).join(", ");
}
