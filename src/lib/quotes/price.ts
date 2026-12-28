// Works out a quotation's price. Used for the live total in the builder and again on the server, which is the one that counts.
import { billableHours } from "../pricing";
import { formatNZD } from "../settings";
import { SERVICES, hasDelivery, isStandard } from "./catalogue";
import type { QuoteInput, ServiceCharge } from "./schema";

export type PriceLine = { label: string; cents: number | null; note?: string };
/** An extra billed by the hour on the day. It's shown to the customer but isn't part of the total. */
export type Extra = { label: string; rateCents: number; hours: number | null; estimateCents: number | null };
export type QuotePrice = {
  hourly: boolean;          // the main job is billed by the hour, so the total is an estimate
  lines: PriceLine[];       // adds up to totalCents
  totalCents: number | null;
  gstCents: number | null;  // the GST inside the total
  extras: Extra[];
  withExtrasCents: number | null;
  depositCents: number | null;
  balanceCents: number | null;
  allInclusive: boolean;    // a fixed total with nothing left to be billed later
};

export const gstIn = (cents: number) => Math.round((cents * 3) / 23);
const h = (n: number) => `${Number(n.toFixed(2))} hour${n === 1 ? "" : "s"}`;
export const hoursText = h;
export const rateText = (c: number) => `${formatNZD(c)} per hour including GST`;

/** The services staff ticked, standard and custom together, in the order they're listed. */
export function chosen(i: QuoteInput): { id: string; label: string; standard: boolean; c: ServiceCharge }[] {
  return [
    ...SERVICES.flatMap((s) => { const c = i.services[s.id]; return c?.on ? [{ id: s.id as string, label: s.label as string, standard: isStandard(s.id), c: isStandard(s.id) ? { ...c, mode: "included" as const } : c }] : []; }),
    ...i.custom.flatMap((c, n) => (c.on && c.label ? [{ id: `custom${n}`, label: c.label, standard: false, c }] : [])),
  ];
}

export function movingHours(i: QuoteInput): number | null {
  const p = i.pricing;
  if (p.estimatedHours == null || p.estimatedHours <= 0) return null;
  return billableHours(p.estimatedHours + (p.yardToYard ? p.yardMinutes / 60 : 0), p.minimumHours ?? 0, p.incrementMinutes);
}

export function priceQuote(i: QuoteInput): QuotePrice {
  const p = i.pricing;
  const hourly = p.mode === "hourly";
  const lines: PriceLine[] = [];
  const extras: Extra[] = [];
  if (hourly) {
    const hrs = movingHours(i);
    lines.push({
      label: hrs == null ? "Moving, by the hour" : `Moving, about ${h(hrs)} at ${formatNZD(p.hourlyCents)} per hour`,
      cents: hrs == null || p.hourlyCents == null ? null : Math.round(hrs * p.hourlyCents),
      note: hrs != null && p.yardToYard && p.yardMinutes ? `includes ${p.yardMinutes} minutes of yard-to-yard travel` : undefined,
    });
    if (p.travelCents) lines.push({ label: p.travelLabel || "Travel or call-out fee", cents: p.travelCents });
  } else {
    lines.push({ label: "Moving service, fixed price", cents: p.fixedCents });
  }
  for (const s of chosen(i)) {
    if (s.c.mode === "fixed") lines.push({ label: s.label, cents: s.c.cents });
    if (s.c.mode === "moving_rate" || s.c.mode === "own_rate") {
      const rate = s.c.mode === "own_rate" ? s.c.rateCents : p.hourlyCents;
      const est = rate != null && s.c.hours ? Math.round(rate * s.c.hours) : null;
      extras.push({ label: s.label, rateCents: rate ?? 0, hours: s.c.hours || null, estimateCents: est });
    }
  }
  for (const c of p.charges) if (c.label || c.cents) lines.push({ label: c.label || "Additional charge", cents: c.cents });

  const open = lines.some((l) => l.cents == null);
  const before = lines.reduce((n, l) => n + (l.cents ?? 0), 0);
  if (p.discount.type !== "none" && p.discount.value > 0 && !open) {
    const off = p.discount.type === "percent" ? Math.round((before * Math.min(p.discount.value, 100)) / 100) : Math.min(p.discount.value, before);
    lines.push({ label: `${p.discount.label || "Discount"}${p.discount.type === "percent" ? ` (${p.discount.value}%)` : ""}`, cents: -Math.round(off) });
  }
  const totalCents = open ? null : lines.reduce((n, l) => n + (l.cents ?? 0), 0);
  const extrasKnown = extras.every((e) => e.estimateCents != null);
  const withExtrasCents = totalCents == null || !extrasKnown ? null : totalCents + extras.reduce((n, e) => n + (e.estimateCents ?? 0), 0);
  const d = i.deposit;
  const depositCents = !d.required ? 0 : d.mode === "amount" ? d.cents : totalCents == null ? null : Math.round((totalCents * d.percent) / 100);
  return {
    hourly, lines, totalCents, gstCents: totalCents == null ? null : gstIn(totalCents), extras, withExtrasCents, depositCents,
    balanceCents: totalCents == null || depositCents == null ? null : totalCents - depositCents,
    allInclusive: !hourly && totalCents != null && extras.length === 0,
  };
}

/** What has to be fixed before a quote can go to a customer. An empty list means it's ready. */
export function checkQuote(i: QuoteInput, today: string): string[] {
  const p = i.pricing, q = priceQuote(i), out: string[] = [];
  const labour = i.kind === "labour";
  if (!i.pickup) out.push(labour ? "Add the job address." : "Add the collection address.");
  if (!labour && i.kind !== "custom" && !i.delivery) out.push("Add the delivery address.");
  if (!labour && i.kind !== "custom" && i.movers < 1) out.push("Choose how many movers are coming.");
  if (labour && i.movers < 1) out.push("Choose how many helpers are coming.");
  if (!labour && i.load === "dedicated" && i.kind !== "custom" && !i.vehicles.length) out.push("Choose a truck.");
  if (i.load === "shared" && !i.reservedM3) out.push("Enter the truck space reserved for this load (m³).");
  if (p.mode === "hourly" && !p.hourlyCents) out.push("Enter the moving hourly rate.");
  if (p.mode === "fixed" && !p.fixedCents) out.push("Enter the fixed price.");
  for (const s of chosen(i)) {
    if (s.c.mode === "fixed" && !s.c.cents) out.push(`Enter a price for "${s.label}", or mark it as included.`);
    if (s.c.mode === "own_rate" && !s.c.rateCents) out.push(`Enter the hourly rate for "${s.label}".`);
    if (s.c.mode === "moving_rate" && !p.hourlyCents) out.push(`"${s.label}" uses the moving hourly rate, so enter that rate.`);
  }
  for (const c of p.charges) {
    if (!c.label && !c.cents) continue;
    if (!c.label) out.push("Name every additional charge.");
    else if (!c.cents) out.push(`Enter an amount for "${c.label}", or remove it.`);
    const twice = c.label && chosen(i).find((s) => s.c.mode !== "excluded" && (same(s.id)?.test(c.label) || s.label.toLowerCase() === c.label.toLowerCase()));
    if (twice) out.push(`"${c.label}" would be charged twice: "${twice.label}" is already ${twice.c.mode === "included" ? "included in" : "priced on"} this quote.`);
  }
  const names = [...i.custom.filter((c) => c.on && c.label).map((c) => c.label.toLowerCase())];
  for (const c of i.custom) {
    if (!c.on || !c.label) continue;
    const twice = chosen(i).find((s) => !s.id.startsWith("custom") && s.c.mode !== "excluded" && same(s.id)?.test(c.label));
    if (twice && c.mode !== "included" && c.mode !== "excluded") out.push(`"${c.label}" would be charged twice: "${twice.label}" is already on this quote.`);
  }
  if (new Set(names).size !== names.length) out.push("The same custom service is listed twice.");
  if (q.totalCents != null && q.totalCents <= 0) out.push("The total must be more than $0. Check the discount.");
  if (i.deposit.required) {
    if (q.depositCents == null) out.push(i.deposit.mode === "amount" ? "Enter the deposit amount." : "Enter the estimated hours so the deposit can be worked out, or use a set amount.");
    else if (q.depositCents <= 0) out.push("The deposit must be more than $0, or turn it off.");
    else if (q.totalCents != null && q.depositCents > q.totalCents) out.push("The deposit is more than the total.");
  }
  const s = i.schedule;
  if (s.date && s.date < today) out.push("The proposed date has already passed.");
  if (s.dateTo && (!s.date || s.dateTo < s.date)) out.push("The last date is before the first date.");
  if ((s.timeMode === "exact" || s.timeMode === "estimated") && !s.time) out.push("Choose the start time, or pick another start time option.");
  if (s.timeMode === "window" && (!s.time || !s.timeTo || s.timeTo <= s.time)) out.push("Check the arrival window: it needs a start and a later finish.");
  if (hasDelivery(i.kind)) {
    if (s.deliveryFrom && s.date && s.deliveryFrom < s.date) out.push("The delivery date is before the collection date.");
    if (s.deliveryTo && (!s.deliveryFrom || s.deliveryTo < s.deliveryFrom)) out.push("The last delivery date is before the first.");
    if ((s.deliveryTime || s.deliveryTimeTo) && (!s.deliveryTime || !s.deliveryTimeTo || s.deliveryTimeTo <= s.deliveryTime)) out.push("Check the delivery window: it needs a start and a later finish.");
  }
  return [...new Set(out)];
}
const same = (id: string) => SERVICES.find((s) => s.id === id)?.same;

/** Worth a second look, but not wrong. */
export function warnQuote(i: QuoteInput, volumeM3: number | null): string[] {
  const out: string[] = [];
  if (i.pricing.mode === "hourly" && i.pricing.yardToYard && i.pricing.travelCents) out.push("Yard-to-yard time and a travel fee are both on. Check the customer isn't paying for travel twice.");
  const caps = i.vehicles.map((v) => (v.capacityM3 == null ? null : v.capacityM3 * v.qty));
  const cap = caps.includes(null) ? null : caps.reduce<number>((a, b) => a + (b ?? 0), 0);
  if (i.load === "dedicated" && volumeM3 && caps.length && cap != null && volumeM3 > cap) out.push(`The customer's items are about ${volumeM3} m³, more than the ${cap} m³ of truck space chosen.`);
  if (i.load === "shared" && volumeM3 && i.reservedM3 && volumeM3 > i.reservedM3) out.push(`The customer's items are about ${volumeM3} m³, more than the ${i.reservedM3} m³ reserved.`);
  if (!i.schedule.date) out.push("There's no proposed date, so the quote says it's to be confirmed.");
  if (i.pricing.mode === "hourly" && !i.pricing.estimatedHours) out.push("Without estimated hours the customer won't see an estimated total.");
  return out;
}
