// Fills a new quote from the booking, the chosen template, the fleet and the saved rates, so staff only check it.
import { to24h } from "../admin/nzTime";
import type { PricingConfig } from "../pricingConfig";
import { tripType } from "../tripDistance";
import { SERVICE_IDS, isStandard, type QuoteKind } from "./catalogue";
import type { QuoteGeneral, QuoteInput, QuoteTemplate, QuoteVehicle, ServiceCharge } from "./schema";

export type Fleet = { id: string; name: string; vehicle_type: string; capacity_m3: number | null; tail_lift: boolean; equipment: string };
export type BookingForQuote = {
  id: string; reference: string; service: string; status: string; is_test: boolean; move_date: string | null; start_time: string | null; date_flexible: boolean;
  details: Record<string, unknown>; volume_m3: number | null; notes: string | null; high_value_items: string | null;
  customer: { full_name: string; email: string; phone: string };
  stops: { kind: string; address: string; property_type: string | null; stairs: string | null; lift: boolean | null; flags: string[] }[];
  items: { name: string; quantity: number }[];
  /** The price now on the booking. provisional = worked out by the website and not checked by anyone yet. */
  price: { cents: number | null; provisional: boolean };
};

export const fromFleet = (v: Fleet): QuoteVehicle => ({
  vehicleId: v.id, name: v.name, type: v.vehicle_type, capacityM3: v.capacity_m3 == null ? null : Number(v.capacity_m3), tailLift: v.tail_lift, equipment: v.equipment, qty: 1,
});

export function suggestKind(b: Pick<BookingForQuote, "service" | "details" | "stops">): QuoteKind {
  if (b.service === "helpers") return "labour";
  const t = tripType(b.stops.map((s) => s.address));
  if (t.interIsland) return "long_distance";
  if (t.far) return "regional";
  return b.service === "hourly" ? "local_hourly" : "local_fixed";
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : null);
const firstName = (n: string) => n.trim().split(/\s+/)[0] ?? "";
/** The smallest active truck that fits, or the biggest there is. */
export function bestTruck(fleet: Fleet[], volume: number | null): Fleet | undefined {
  const sized = fleet.filter((v) => v.capacity_m3 != null).sort((a, b) => Number(a.capacity_m3) - Number(b.capacity_m3));
  return sized.find((v) => !volume || Number(v.capacity_m3) >= volume) ?? sized.at(-1) ?? fleet[0];
}
export function movingRate(pc: PricingConfig, kind: string, tier: unknown, movers: number): number | null {
  if (kind === "labour") return pc.helpers.perHelperCentsPerHour == null ? null : pc.helpers.perHelperCentsPerHour * movers;
  return pc.hourly.rates[tier === "premium" ? "premium" : "standard"]?.[String(movers)] ?? null;
}

export function prefill(b: BookingForQuote, t: QuoteTemplate, g: QuoteGeneral, pc: PricingConfig, fleet: Fleet[]): QuoteInput {
  const c = t.content, d = b.details, labour = c.kind === "labour";
  const movers = num(d.helpers) ?? num(d.movers) ?? 2;
  const pickups = b.stops.filter((s) => s.kind !== "dropoff"), drops = b.stops.filter((s) => s.kind === "dropoff");
  const truck = labour ? undefined : bestTruck(fleet, b.volume_m3);
  const blank = (): ServiceCharge => ({ on: false, mode: "included", rateCents: null, hours: null, cents: null });
  const services = Object.fromEntries(SERVICE_IDS.map((id) => {
    const mode = c.services[id];
    return [id, { ...blank(), on: !!mode, mode: mode ?? (isStandard(id) ? "included" : "fixed") }];
  })) as QuoteInput["services"];
  // Packing the customer asked for is priced at the saved packing rate, unless the template already includes it.
  if (d.packing && !c.services.packing) {
    const packers = num(d.packers) ?? 1, rate = pc.hourly.packingPerPackerCentsPerHour;
    services.packing = labour ? { ...blank(), on: true } : { ...blank(), on: true, mode: "own_rate", rateCents: rate == null ? null : rate * packers, hours: num(d.packingHours) };
    if (d.supplies) services.materials = { ...blank(), on: true, mode: "fixed", cents: pc.hourly.suppliesCents };
  }
  if (b.stops.length > 2 && !c.services.stops) services.stops = { ...blank(), on: true };
  const cfg = labour ? pc.helpers : pc.hourly;
  const estimated = num(d.hours) ?? num(d.hoursEstimate);
  const join = (s: { address: string }[]) => s.map((x) => x.address.trim()).filter(Boolean).join(" and ");
  // An hourly estimate isn't a fixed price, so it's never copied into one.
  const known = c.pricingMode === "fixed" && b.service === "fixed" ? b.price.cents : null;
  return {
    kind: c.kind, title: "", customerFirstName: firstName(b.customer.full_name),
    pickup: join(pickups).slice(0, 300), delivery: join(drops).slice(0, 300),
    vehicles: truck ? [fromFleet(truck)] : [], movers, load: c.load, reservedM3: c.load === "shared" ? b.volume_m3 : null,
    pricing: {
      mode: c.pricingMode, hourlyCents: movingRate(pc, c.kind, d.tier, movers), minimumHours: cfg.minimumHours, incrementMinutes: cfg.incrementMinutes, estimatedHours: estimated,
      // Hours from the website already cover the trip from our yard and back.
      yardToYard: c.pricingMode === "hourly" && !labour, yardMinutes: estimated ? 0 : pc.fixed.yardMinutes,
      travelCents: null, travelLabel: "Travel fee", fixedCents: known, discount: { type: "none", value: 0, label: "Discount" }, charges: [],
    },
    services, custom: [], inclusions: [], exclusions: c.exclusions, conditions: c.conditions,
    schedule: {
      date: b.move_date ?? "", dateTo: "", timeMode: c.timeMode === "estimated" && !b.start_time ? "tbc" : c.timeMode, time: b.start_time ? to24h(b.start_time) : "", timeTo: "",
      deliveryFrom: "", deliveryTo: "", deliveryTime: "", deliveryTimeTo: "",
    },
    deposit: c.deposit ?? g.deposit, paymentTerms: g.paymentTerms, validDays: c.validDays ?? g.validDays,
    showEquipment: true, equipmentStatement: c.equipmentStatement || (labour ? g.labourEquipmentStatement : g.equipmentStatement),
    body: c.body, edited: null, sender: g.senderName, signature: g.signature, internalNote: "",
  };
}

/** Changing template keeps what staff already entered about the job and swaps the wording, services and terms. */
export function applyTemplate(now: QuoteInput, fresh: QuoteInput): QuoteInput {
  return {
    ...fresh, title: now.title, customerFirstName: now.customerFirstName, pickup: now.pickup, delivery: now.delivery || fresh.delivery,
    vehicles: fresh.kind === "labour" ? [] : now.vehicles.length ? now.vehicles : fresh.vehicles, movers: now.movers,
    reservedM3: now.reservedM3 ?? fresh.reservedM3,
    pricing: { ...fresh.pricing, fixedCents: now.pricing.fixedCents ?? fresh.pricing.fixedCents, estimatedHours: now.pricing.estimatedHours, charges: now.pricing.charges, discount: now.pricing.discount,
      hourlyCents: (now.kind === "labour") === (fresh.kind === "labour") ? now.pricing.hourlyCents ?? fresh.pricing.hourlyCents : fresh.pricing.hourlyCents },
    custom: now.custom, inclusions: now.inclusions, schedule: { ...now.schedule, timeMode: fresh.schedule.timeMode }, internalNote: now.internalNote,
  };
}
