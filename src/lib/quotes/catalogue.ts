// The fixed lists behind the Quote Offer Builder: move types, services and how each one can be charged.

export const KINDS = [
  { id: "local_hourly", label: "Local Move: Hourly Rate", short: "Local, hourly" },
  { id: "local_fixed", label: "Local Move: Fixed Price", short: "Local, fixed" },
  { id: "regional", label: "Long Local / Regional Move", short: "Regional" },
  { id: "long_distance", label: "Long-Distance / Inter-Island Move", short: "Long-distance" },
  { id: "shared_load", label: "Shared Load / Backload", short: "Shared load" },
  { id: "packing", label: "Packing and Moving Service", short: "Packing and moving" },
  { id: "labour", label: "Labour-Only Service", short: "Labour only" },
  { id: "custom", label: "Custom Quotation", short: "Custom" },
] as const;
export type QuoteKind = (typeof KINDS)[number]["id"];
export const KIND_IDS = KINDS.map((k) => k.id) as [QuoteKind, ...QuoteKind[]];
export const kindLabel = (k: string) => KINDS.find((x) => x.id === k)?.label ?? k;
export const kindShort = (k: string) => KINDS.find((x) => x.id === k)?.short ?? k;
/** Moves that are collected and delivered on different days, or in a delivery window. */
export const hasDelivery = (k: string) => k === "long_distance" || k === "shared_load";

/**
 * same: words that mean the same service. An extra charge with one of these names is refused while the service is already
 * priced or included, so the customer is never charged for it twice.
 */
type Service = { id: string; label: string; standard?: boolean; same: RegExp };
export const SERVICES = [
  { id: "loading", label: "Loading", standard: true, same: /^(un)?loading\b/i },
  { id: "transport", label: "Transportation", standard: true, same: /^transport(ation)?\b/i },
  { id: "unloading", label: "Unloading", standard: true, same: /^unloading\b/i },
  { id: "protection", label: "Standard furniture protection", standard: true, same: /\b(furniture protection|moving blankets?)\b/i },
  { id: "placement", label: "Furniture placement at the delivery address", standard: true, same: /\bfurniture placement\b/i },
  { id: "packing", label: "Packing household belongings", same: /^pack(ing)?\b(?!.*\b(materials?|boxes|supplies)\b)/i },
  { id: "unpacking", label: "Unpacking household belongings", same: /^unpack(ing)?\b/i },
  { id: "disassembly", label: "Furniture disassembly when required", same: /\b(dis-?assembl|dismantl)/i },
  { id: "reassembly", label: "Furniture reassembly when required", same: /\b(re-?assembl)/i },
  { id: "materials", label: "Packing materials and moving boxes", same: /\b(packing (materials?|boxes|supplies)|moving boxes)\b/i },
  { id: "heavy", label: "Heavy or special-item handling", same: /\b(heavy|special[- ]items?|piano|spa pool)\b/i },
  { id: "stops", label: "Additional collection or delivery stops", same: /\b(additional|extra) .*\bstops?\b/i },
  { id: "storage", label: "Temporary storage", same: /\bstorage\b/i },
  { id: "movers", label: "Additional movers", same: /\b(additional|extra) movers?\b/i },
] as const satisfies readonly Service[];
export type ServiceId = (typeof SERVICES)[number]["id"];
export const SERVICE_IDS = SERVICES.map((s) => s.id) as [ServiceId, ...ServiceId[]];
export const isStandard = (id: string) => ["loading", "transport", "unloading", "protection", "placement"].includes(id);
/** Services whose price is often a time charge, shown first in the builder. */
export const TIMED: readonly string[] = ["packing", "unpacking", "disassembly", "reassembly"];

export const CHARGE_MODES = [
  { id: "included", label: "Included in the moving price" },
  { id: "moving_rate", label: "At the moving hourly rate" },
  { id: "own_rate", label: "At a separate hourly rate" },
  { id: "fixed", label: "At a fixed price" },
  { id: "excluded", label: "Not included (say so on the quote)" },
] as const;
export type ChargeMode = (typeof CHARGE_MODES)[number]["id"];
export const CHARGE_IDS = CHARGE_MODES.map((c) => c.id) as [ChargeMode, ...ChargeMode[]];

export const TIME_MODES = [
  { id: "exact", label: "Exact start time" },
  { id: "estimated", label: "Estimated start time" },
  { id: "window", label: "Arrival time window" },
  { id: "flexible", label: "Flexible start time" },
  { id: "tbc", label: "To be confirmed" },
  { id: "hidden", label: "Don't show a start time" },
] as const;
export type TimeMode = (typeof TIME_MODES)[number]["id"];
export const TIME_IDS = TIME_MODES.map((t) => t.id) as [TimeMode, ...TimeMode[]];

export const QUOTE_STATUSES: Record<string, { label: string; tone: string }> = {
  needed: { label: "Quote needed", tone: "bg-amber-50 text-amber-800 ring-amber-600/30" },
  draft: { label: "Draft", tone: "bg-slate-100 text-slate-700 ring-slate-500/20" },
  sent: { label: "Quote sent", tone: "bg-blue-50 text-blue-700 ring-blue-600/20" },
  viewed: { label: "Viewed", tone: "bg-violet-50 text-violet-700 ring-violet-600/20" },
  accepted: { label: "Accepted", tone: "bg-emerald-50 text-emerald-700 ring-emerald-600/20" },
  declined: { label: "Declined", tone: "bg-red-50 text-red-700 ring-red-600/20" },
  expired: { label: "Expired", tone: "bg-orange-50 text-orange-800 ring-orange-600/30" },
  revised: { label: "Revised", tone: "bg-slate-50 text-slate-500 ring-slate-400/20" },
  cancelled: { label: "Cancelled", tone: "bg-slate-50 text-slate-500 ring-slate-400/20" },
};
/** A sent quote is only good until its last valid day. Worked out when read, so nothing has to run at midnight. */
export const liveStatus = (q: { status: string; valid_until: string | null }, today: string) =>
  (q.status === "sent" || q.status === "viewed") && q.valid_until && q.valid_until < today ? "expired" : q.status;
export const optionName = (n: number) => `Option ${String.fromCharCode(64 + Math.min(Math.max(n, 1), 26))}`;
/** Bookings that can still be quoted. Later ones already have an agreed price or an invoice. */
export const QUOTABLE = ["request", "needs_review", "quoted", "expired"];
/** The quote's own status, kept apart from the booking and payment status. */
export const bookingQuoteStatus = (offers: { status: string; valid_until: string | null }[], today: string) => {
  const s = offers.map((o) => liveStatus(o, today));
  return ["accepted", "viewed", "sent", "draft", "declined", "expired"].find((x) => s.includes(x)) ?? "needed";
};
