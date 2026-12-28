// Turns a template's wording and the chosen details into the customer's message. Pure, so the preview and the server agree.
import { formatNZDate } from "../dates";
import { formatNZD } from "../settings";
import { SERVICES, hasDelivery } from "./catalogue";
import { chosen, hoursText, movingHours, priceQuote, rateText, type QuotePrice } from "./price";
import type { QuoteInput, QuoteVehicle } from "./schema";

export const VARIABLES: Record<string, string> = {
  customer_first_name: "Customer's first name",
  pickup_location: "Collection address", delivery_location: "Delivery address",
  hourly_rate: "Moving hourly rate", quote_total: "Fixed total", estimated_total: "Estimated total for an hourly move", estimated_duration: "Estimated hours",
  minimum_hours: "Minimum booking", yard_to_yard: "When the clock starts and stops",
  vehicle_capacity: "Truck size in m³", tail_lift_description: "Tail lift wording, only if the truck has one", vehicle_type: "Type of truck",
  number_of_movers: "How many movers", service_type: "Dedicated truck or shared load", reserved_volume: "Reserved truck space",
  core_services: "Loading, transportation and unloading (only the ones ticked)", selected_included_services: "Every other included service, one per line",
  equipment_statement: "Standard equipment statement",
  moving_date: "Moving date", proposed_start_time: "Start time", collection_date_or_window: "Collection date and time", delivery_date_or_window: "Delivery date and time",
  additional_charges: "Extra charges, on one line", additional_services_and_charges: "Extra services and charges, as a list",
  exclusions: "What's not included, as a list", special_conditions: "Special conditions, as a list",
  all_inclusive_statement: "The all-inclusive sentence, only when it's true", deposit_and_payment_terms: "Deposit and payment terms",
  staff_name: "Your name", signature: "Company signature",
};
export const ALL_INCLUSIVE = "Our quoted price is all-inclusive for the agreed services, with no hidden fees.";
export const claimsAllInclusive = (s: string) => /all[- ]inclusive|no hidden (fees|charges|costs)/i.test(s);

/** "13:30" -> "1:30 pm" */
export function clockText(t: string): string {
  const [hh, mm] = t.split(":").map(Number);
  return `${hh % 12 || 12}:${String(mm).padStart(2, "0")} ${hh < 12 ? "am" : "pm"}`;
}
/** "9:00–10:00 am", or "11:00 am–1:00 pm" across midday. */
export function windowText(a: string, b: string): string {
  const x = clockText(a), y = clockText(b);
  return x.slice(-2) === y.slice(-2) ? `${x.slice(0, -3)}–${y}` : `${x}–${y}`;
}
const dates = (a: string, b: string) => (a ? (b && b !== a ? `${formatNZDate(a)} to ${formatNZDate(b)}` : formatNZDate(a)) : "");

/** Empty when staff chose to leave the start time off the quote. */
export function startText(s: QuoteInput["schedule"]): string {
  switch (s.timeMode) {
    case "exact": return s.time ? clockText(s.time) : "";
    case "estimated": return s.time ? `About ${clockText(s.time)} (estimated)` : "";
    case "window": return s.time && s.timeTo ? `Arrival between ${windowText(s.time, s.timeTo)}` : "";
    case "flexible": return "Flexible";
    case "tbc": return "To be confirmed";
    default: return "";
  }
}
export const moveDateText = (s: QuoteInput["schedule"]) => dates(s.date, s.dateTo) || "To be confirmed";
export function deliveryText(s: QuoteInput["schedule"]): string {
  const d = dates(s.deliveryFrom, s.deliveryTo);
  const w = s.deliveryTime && s.deliveryTimeTo ? windowText(s.deliveryTime, s.deliveryTimeTo) : "";
  return d ? `${d}${w ? `, ${w}` : ""} (estimated)` : w ? `To be confirmed, ${w}` : "To be confirmed";
}

const NUM = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const word = (n: number) => NUM[n] ?? String(n);
const TAIL = "equipped with a hydraulic tail lift";
/** One line per kind of truck, e.g. "2 × 20 m³ trucks equipped with a hydraulic tail lift". Never uses the office's name for it. */
export function vehicleLine(v: QuoteVehicle): string {
  const base = `${v.capacityM3 ? `${v.capacityM3} m³ ` : ""}truck${v.qty > 1 ? "s" : ""}${v.tailLift ? `, ${v.qty > 1 ? "each " : ""}${TAIL}` : ""}`.replace(", equipped", " equipped");
  const s = v.qty > 1 ? `${word(v.qty)} ${base}` : base;
  return s[0].toUpperCase() + s.slice(1);
}
/** Identical trucks are shown together. */
export function groupVehicles(vs: QuoteVehicle[]): QuoteVehicle[] {
  const out: QuoteVehicle[] = [];
  for (const v of vs) {
    const hit = out.find((o) => o.capacityM3 === v.capacityM3 && o.tailLift === v.tailLift && o.type === v.type);
    if (hit) hit.qty += v.qty; else out.push({ ...v });
  }
  return out;
}

const CORE = ["loading", "transport", "unloading"];
export function coreText(i: QuoteInput): string {
  const on = CORE.filter((id) => i.services[id as "loading"]?.on).map((id) => SERVICES.find((s) => s.id === id)!.label.toLowerCase());
  const t = on.length > 1 ? `${on.slice(0, -1).join(", ")} and ${on.at(-1)}` : on[0] ?? "";
  return t && t[0].toUpperCase() + t.slice(1);
}
export const included = (i: QuoteInput) => [...chosen(i).filter((s) => s.c.mode === "included" && !CORE.includes(s.id)).map((s) => s.label), ...i.inclusions.filter(Boolean)];
export const excluded = (i: QuoteInput) => [...chosen(i).filter((s) => s.c.mode === "excluded").map((s) => s.label), ...i.exclusions.filter(Boolean)];

/** Everything charged apart from the main job, in the customer's words. */
export function extraLines(i: QuoteInput, q: QuotePrice): string[] {
  const inTotal = q.hourly ? "" : ", already part of the total price";
  return [
    ...q.lines.slice(1).map((l) => (l.cents == null ? `${l.label}: price to be confirmed` : l.cents < 0 ? `${l.label}: ${formatNZD(-l.cents)} off${q.hourly ? "" : ", already taken off the total price"}` : `${l.label}: ${formatNZD(l.cents)} including GST${inTotal}`)),
    ...q.extras.map((e) => `${e.label}: ${rateText(e.rateCents)}, charged separately${e.hours ? ` (about ${hoursText(e.hours)}, estimated ${formatNZD(e.estimateCents)})` : ""}`),
  ];
}

export function depositText(i: QuoteInput, q: QuotePrice, instructions: string): string {
  const d = i.deposit.required && q.depositCents ? `A deposit of ${formatNZD(q.depositCents)} including GST is required to confirm your booking.${instructions ? ` ${instructions}` : ""}` : "";
  return [d, i.paymentTerms].filter(Boolean).join("\n\n");
}

export const equipmentText = (i: QuoteInput) => (i.showEquipment ? i.equipmentStatement : "");
const block = (title: string, items: string[]) => (items.length ? `${title}\n${items.map((x) => `* ${x}`).join("\n")}` : "");

function values(i: QuoteInput, q: QuotePrice, ctx: { staffName: string; paymentInstructions: string }): Record<string, string> {
  const p = i.pricing, extra = extraLines(i, q), hrs = movingHours(i), labour = i.kind === "labour";
  return {
    customer_first_name: i.customerFirstName || "there",
    pickup_location: i.pickup, delivery_location: i.delivery,
    hourly_rate: p.hourlyCents ? formatNZD(p.hourlyCents) : "", quote_total: q.totalCents != null ? formatNZD(q.totalCents) : "",
    estimated_total: q.hourly && q.totalCents != null ? `${formatNZD(q.totalCents)} including GST, based on ${hoursText(hrs ?? 0)}` : "",
    estimated_duration: q.hourly && hrs != null ? `About ${hoursText(hrs)}` : "",
    minimum_hours: q.hourly && p.minimumHours ? hoursText(p.minimumHours) : "",
    yard_to_yard: q.hourly && p.yardToYard ? "Time is charged from when we leave our yard until we return" : "",
    number_of_movers: i.movers ? word(i.movers) : "",
    service_type: labour ? "" : i.load === "shared" ? "Shared-load service" : "Dedicated truck service",
    reserved_volume: i.reservedM3 ? String(i.reservedM3) : "",
    core_services: coreText(i), selected_included_services: included(i).join("\n"),
    equipment_statement: equipmentText(i),
    moving_date: moveDateText(i.schedule), proposed_start_time: startText(i.schedule),
    collection_date_or_window: moveDateText(i.schedule), delivery_date_or_window: hasDelivery(i.kind) ? deliveryText(i.schedule) : "",
    additional_charges: extra.join("; "),
    additional_services_and_charges: block("Additional services and charges:", extra),
    exclusions: block("Not included:", excluded(i)), special_conditions: block("Please note:", i.conditions.filter(Boolean)),
    all_inclusive_statement: q.allInclusive ? ALL_INCLUSIVE : "",
    deposit_and_payment_terms: depositText(i, q, ctx.paymentInstructions),
    staff_name: ctx.staffName, signature: i.signature,
  };
}

/** Lets staff switch a template between hourly and fixed without rewriting its price sentence. */
const priceWording = (body: string, hourly: boolean) => hourly
  ? body.replace(/for a total fixed price of \{\{\s*quote_total\s*\}\}/g, "at an hourly rate of {{hourly_rate}}").replace(/a total fixed price of \{\{\s*quote_total\s*\}\}/g, "an hourly rate of {{hourly_rate}}")
    .replace(/a discounted shared-load rate of \{\{\s*quote_total\s*\}\}/g, "an hourly rate of {{hourly_rate}}")
  : body.replace(/at an hourly rate of \{\{\s*hourly_rate\s*\}\}/g, "for a total fixed price of {{quote_total}}");

const TOKEN = /\{\{\s*(\w+)\s*\}\}/g;
const isBullet = (l: string) => /^\s*[*•-]\s+/.test(l);
/** Lines can vanish, words can't: a bullet with a missing detail is dropped, and nothing in {{ }} ever reaches a customer. */
export function renderMessage(i: QuoteInput, ctx: { staffName: string; paymentInstructions: string }): string {
  const q = priceQuote(i);
  const vals = values(i, q, ctx);
  const body = priceWording(i.body.replace(/\r\n?/g, "\n"), q.hourly);
  const lines = body.split("\n");
  // Wording typed straight into a template counts as already listed.
  const listed = new Set<string>();

  const fill = (line: string, extra: Record<string, string> = {}): string | null => {
    const v = { ...vals, ...extra };
    const bullet = isBullet(line);
    if (!bullet) {
      if (!v.delivery_location) line = line.replace(/from \{\{\s*pickup_location\s*\}\} to \{\{\s*delivery_location\s*\}\}/g, v.pickup_location ? "at {{pickup_location}}" : "");
      line = line.replace(/\{\{\s*(quote_total|hourly_rate)\s*\}\}/g, (m, k: string) => (v[k] ? m : "[price to add]"));
    }
    let missing = false;
    const only = /^\s*(?:[*•-]\s+)?\{\{\s*\w+\s*\}\}\s*$/.test(line);
    let out = line.replace(TOKEN, (_, k: string) => { if (!v[k] && k !== "tail_lift_description") missing = true; return v[k] ?? ""; });
    if (missing && (bullet || only)) return null;
    if (/\{\{\s*number_of_movers/.test(line) && i.movers === 1) out = out.replace(/\b(movers|helpers|packers)\b/g, (w) => w.slice(0, -1));
    out = out.replace(/ {2,}/g, " ").replace(/ +([.,;:])/g, "$1").trimEnd();
    if (!q.allInclusive && claimsAllInclusive(out)) return null;
    return out;
  };

  const out: string[] = [];
  let heading: number | null = null; // a heading whose list came out empty is removed
  let kept = 0;
  const closeHeading = () => { if (heading != null && kept === 0) out.splice(heading, 1); heading = null; };
  const add = (l: string) => {
    if (isBullet(l)) {
      const key = l.replace(/^\s*[*•-]\s+/, "").trim().toLowerCase();
      if (!key || listed.has(key)) return;
      listed.add(key);
      kept += 1;
      out.push(l.replace(/^\s*[*•-]\s+/, "* "));
    } else out.push(l);
  };
  const isCore = (s: string) => /^(loading|transportation|unloading)$/i.test(s) && /\{\{\s*core_services|loading, transportation and unloading/i.test(body);

  lines.forEach((line, n) => {
    if (isBullet(line)) {
      if (/\{\{\s*(vehicle_capacity|tail_lift_description|vehicle_type)\s*\}\}/.test(line)) {
        if (i.load === "shared" && i.kind === "shared_load") return;
        for (const v of groupVehicles(i.vehicles)) {
          const cap = v.capacityM3 ? String(v.capacityM3) : "";
          let l = cap ? line : line.replace(/\{\{\s*vehicle_capacity\s*\}\}(\s*m³)?\s*/g, "");
          if (v.qty > 1) l = l.replace(/^(\s*[*•-]\s+)/, `$1${word(v.qty)} `).replace(/\btruck\b/g, "trucks");
          const r = fill(l, { vehicle_capacity: cap, tail_lift_description: v.tailLift ? TAIL : "", vehicle_type: v.type || "truck" });
          if (r) add(r.replace(/^(\* )([a-z])/, (_, b: string, c: string) => b + c.toUpperCase()));
        }
        return;
      }
      const one = /^\s*[*•-]\s+\{\{\s*(\w+)\s*\}\}\s*$/.exec(line);
      if (one && one[1] === "selected_included_services") { for (const s of included(i)) if (!isCore(s)) add(`* ${s}`); return; }
      const r = fill(line);
      if (r) add(r);
      return;
    }
    if (line.trim()) closeHeading();
    const r = fill(line);
    if (r == null) return;
    const next = lines.slice(n + 1).find((l) => l.trim());
    if (/:\s*$/.test(line) && next && isBullet(next)) { heading = out.length; kept = 0; }
    out.push(r);
  });
  closeHeading();
  return out.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

/** What the customer gets: the staff member's own edit if there is one, otherwise the automatic wording. */
export function finalMessage(i: QuoteInput, ctx: { staffName: string; paymentInstructions: string }): { text: string; auto: string; stale: boolean } {
  const auto = renderMessage(i, ctx);
  return i.edited ? { text: i.edited.text, auto, stale: i.edited.base !== auto } : { text: auto, auto, stale: false };
}

/** Problems in the wording itself, checked on the server before sending. */
export function checkMessage(i: QuoteInput, ctx: { staffName: string; paymentInstructions: string }): string[] {
  const m = finalMessage(i, ctx), q = priceQuote(i), out: string[] = [];
  if (!m.text.trim()) out.push("The message is empty.");
  if (/\{\{|\}\}/.test(m.text)) out.push("The message still has a {{placeholder}} in it. Replace it with real wording.");
  if (/\[price to add\]/.test(m.text)) out.push("The message has no price yet.");
  if (m.stale) out.push("The quote changed after you edited the message. Rebuild the message, or confirm your wording is still right.");
  if (!q.allInclusive && claimsAllInclusive(m.text)) out.push("The message says the price is all-inclusive, but some of this quote is charged by the hour. Remove that wording.");
  return out;
}
/** Problems in a template's wording, found when an admin saves it rather than when a quote is about to go. */
export function checkWording(body: string): string[] {
  const names = [...body.matchAll(/\{\{\s*([^{}]*?)\s*\}\}/g)].map((m) => m[1]);
  const out = [...new Set(names.filter((n) => !(n in VARIABLES)))].map((n) => `{{${n}}} isn't a detail we can fill in. Check the spelling against the list.`);
  if (/\{\{|\}\}/.test(body.replace(/\{\{[^{}]*\}\}/g, ""))) out.push("A pair of double brackets isn't closed.");
  if (claimsAllInclusive(body)) out.push("Use {{all_inclusive_statement}} for the all-inclusive wording. It only shows when the price really is all-inclusive.");
  return out;
}
