import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DEFAULT_GENERAL, DEFAULT_INSTANT, DEFAULT_TEMPLATES, EQUIPMENT, mergeQuoteSettings } from "../src/lib/quotes/defaults";
import { ALL_INCLUSIVE, checkMessage, clockText, renderMessage, vehicleLine, windowText } from "../src/lib/quotes/message";
import { applyTemplate, prefill, suggestKind, type BookingForQuote, type Fleet } from "../src/lib/quotes/prefill";
import { customerOffer } from "../src/lib/quotes/present";
import { checkQuote, priceQuote, warnQuote } from "../src/lib/quotes/price";
import { generalSchema, inputSchema, instantSchema, templateSchema, type QuoteInput, type QuoteTemplate } from "../src/lib/quotes/schema";
import { KINDS, liveStatus, type QuoteKind } from "../src/lib/quotes/catalogue";
import { DEFAULT_PRICING } from "../src/lib/pricingConfig";

const TODAY = "2026-12-29";
const ctx = { staffName: "Christian", paymentInstructions: DEFAULT_GENERAL.paymentInstructions };
const fleet: Fleet[] = [
  { id: "00000000-0000-4000-8000-000000000001", name: "Blackie", vehicle_type: "Box truck", capacity_m3: 20, tail_lift: true, equipment: "" },
  { id: "00000000-0000-4000-8000-000000000002", name: "Big Blue", vehicle_type: "Box truck", capacity_m3: 40, tail_lift: false, equipment: "" },
];
const booking = (o: Partial<BookingForQuote> = {}): BookingForQuote => ({
  id: "b", reference: "SAM-Q-ABC123", service: "fixed", status: "needs_review", is_test: true, move_date: "2027-01-15", start_time: "9:00 am", date_flexible: false,
  details: { hoursEstimate: 4 }, volume_m3: 16, notes: null, high_value_items: null, customer: { full_name: "Aroha Smith", email: "a@example.co.nz", phone: "021 123 4567" },
  stops: [{ kind: "pickup", address: "1 Riccarton Road, Christchurch", property_type: null, stairs: null, lift: null, flags: [] }, { kind: "dropoff", address: "2 High Street, Rangiora", property_type: null, stairs: null, lift: null, flags: [] }],
  items: [], price: { cents: 98000, provisional: true }, ...o,
});
const template = (kind: QuoteKind): QuoteTemplate => ({ id: kind, name: kind, kind, content: DEFAULT_TEMPLATES.find((t) => t.kind === kind)!, is_default: true, active: true, sort: 1 });
const make = (kind: QuoteKind, change: (i: QuoteInput) => void = () => {}, b = booking()) => {
  const i = structuredClone(prefill(b, template(kind), DEFAULT_GENERAL, DEFAULT_PRICING, fleet));
  change(i);
  return inputSchema.parse(i);
};

describe("built-in templates", () => {
  it("covers every kind of move and matches the database starting rows", () => {
    expect(DEFAULT_TEMPLATES.map((t) => t.kind)).toEqual(KINDS.map((k) => k.id));
    DEFAULT_TEMPLATES.forEach((t) => templateSchema.parse(t));
    generalSchema.parse(DEFAULT_GENERAL); instantSchema.parse(DEFAULT_INSTANT);
    const sql = readFileSync("supabase/migrations/20261229090000_quote_offers.sql", "utf8");
    for (const t of DEFAULT_TEMPLATES) expect(sql).toContain(JSON.stringify(t));
    expect(sql).toContain(JSON.stringify({ general: DEFAULT_GENERAL, instant: DEFAULT_INSTANT }));
  });
  it("never leaves a placeholder behind, whatever is filled in", () => {
    for (const k of KINDS) for (const bare of [false, true]) {
      const i = make(k.id, (x) => { if (bare) { x.vehicles = []; x.delivery = ""; x.pickup = ""; x.schedule.date = ""; x.customerFirstName = ""; x.services = {}; x.pricing.hourlyCents = null; x.pricing.fixedCents = null; } });
      const m = renderMessage(i, ctx);
      expect(m).not.toMatch(/\{\{|\}\}|undefined|null|NaN/);
      expect(m).not.toMatch(/:\n\n[A-Z].*\n\n\*/);
    }
  });
});

describe("local hourly move", () => {
  const hourly = (c: (i: QuoteInput) => void = () => {}) => make("local_hourly", c, booking({ service: "hourly", details: { movers: 2, hours: 3.1, tier: "standard" } }));
  it("reads like the agreed wording", () => {
    expect(renderMessage(hourly((i) => { i.deposit.required = false; }), ctx)).toMatchInlineSnapshot(`
      "Hi Aroha,

      Thank you for considering Sweet as Mover for your upcoming relocation.

      We would be happy to assist you with your move from 1 Riccarton Road, Christchurch to 2 High Street, Rangiora at an hourly rate of $140 including GST.

      Our quotation includes:
      * 20 m³ truck equipped with a hydraulic tail lift
      * Two professional movers
      * Loading, transportation and unloading
      * Standard furniture protection
      * Furniture placement at the delivery address

      Our truck is equipped with trolleys, securing straps, moving blankets and mattress protectors where required, to help secure and protect your belongings throughout the moving process.

      Booking details:
      * Moving date: Friday 15 January 2027
      * Proposed start time: About 9:00 am (estimated)
      * Minimum booking: 1 hour
      * Estimated duration: About 3.25 hours
      * Estimated total: $455 including GST, based on 3.25 hours
      * Time is charged from when we leave our yard until we return

      Final payment is due when the job is finished.

      If you are happy with our offer, please accept our quotation so we can finalise your booking.

      Kind regards,
      Christian
      Sweet as Mover"
    `);
  });
  it("applies the minimum, yard time, travel fee and percent discount", () => {
    const i = hourly((x) => { x.pricing.minimumHours = 2; x.pricing.estimatedHours = 1; x.pricing.yardMinutes = 0; });
    expect(priceQuote(i).totalCents).toBe(28000);
    i.pricing.estimatedHours = 2; i.pricing.yardMinutes = 40;
    expect(priceQuote(i).totalCents).toBe(Math.round(2.75 * 14000));
    i.pricing.travelCents = 6000; i.pricing.discount = { type: "percent", value: 10, label: "Discount" };
    expect(priceQuote(i).totalCents).toBe(38500 + 6000 - 4450);
    expect(warnQuote(i, 16)[0]).toMatch(/travel twice/);
  });
  it("is never called all-inclusive", () => {
    const i = hourly((x) => { x.body += `\n\n${ALL_INCLUSIVE}`; });
    expect(renderMessage(i, ctx)).not.toContain("all-inclusive");
    i.edited = { text: `Hi. ${ALL_INCLUSIVE}`, base: renderMessage(i, ctx) };
    expect(checkMessage(i, ctx).join()).toMatch(/all-inclusive/);
  });
  it("can't be sent without a rate", () => expect(checkQuote(hourly((i) => { i.pricing.hourlyCents = null; }), TODAY)).toContain("Enter the moving hourly rate."));
});

describe("fixed price move", () => {
  it("totals services, charges, discount, GST and deposit", () => {
    const i = make("local_fixed", (x) => {
      x.pricing.fixedCents = 100000;
      x.services.unpacking = { on: true, mode: "fixed", cents: 20000, rateCents: null, hours: null };
      x.pricing.charges = [{ label: "Bridge toll", cents: 1500 }];
      x.pricing.discount = { type: "amount", value: 6500, label: "Weekday discount" };
    });
    const q = priceQuote(i);
    expect(q).toMatchObject({ totalCents: 115000, gstCents: 15000, depositCents: 23000, balanceCents: 92000, allInclusive: true });
    const m = renderMessage(i, ctx);
    expect(m).toContain("for a total fixed price of $1,150 including GST");
    expect(m).toContain("* Unpacking household belongings: $200 including GST, already part of the total price");
    expect(m).toContain("* Weekday discount: $65 off, already taken off the total price");
    expect(m).toContain(ALL_INCLUSIVE);
    expect(m).toContain("A deposit of $230 including GST is required");
    expect(checkQuote(i, TODAY)).toEqual([]);
  });
  it("keeps hourly packing out of a fixed total and drops the all-inclusive promise", () => {
    const i = make("local_fixed", (x) => { x.services.packing = { on: true, mode: "own_rate", rateCents: 6500, hours: 3, cents: 999999 }; });
    const q = priceQuote(i);
    expect(q).toMatchObject({ totalCents: 98000, withExtrasCents: 117500, allInclusive: false });
    const m = renderMessage(i, ctx);
    expect(m).toContain("* Packing household belongings: $65 per hour including GST, charged separately (about 3 hours, estimated $195)");
    expect(m).not.toContain("all-inclusive");
  });
  it("uses the moving rate, and ignores leftover amounts on included services", () => {
    const i = make("local_fixed", (x) => {
      x.pricing.hourlyCents = 18000;
      x.services.disassembly = { on: true, mode: "moving_rate", rateCents: 1, hours: 1, cents: 5 };
      x.services.reassembly = { on: true, mode: "included", rateCents: 9900, hours: 4, cents: 50000 };
    });
    expect(priceQuote(i)).toMatchObject({ totalCents: 98000, withExtrasCents: 116000 });
  });
  it("refuses to charge for the same service twice", () => {
    const charge = (label: string) => checkQuote(make("local_fixed", (x) => { x.services.packing = { on: true, mode: "included", rateCents: null, hours: null, cents: null }; x.pricing.charges = [{ label, cents: 5000 }]; }), TODAY).join();
    expect(charge("Packing")).toMatch(/charged twice/);
    expect(charge("Loading fee")).toMatch(/charged twice/);
    expect(charge("Packing boxes")).toBe("");
    expect(charge("Ferry")).toBe("");
  });
  it("lists excluded services as not included, and leaves unticked ones off", () => {
    const m = renderMessage(make("local_fixed", (x) => { x.services.packing = { on: true, mode: "excluded", rateCents: null, hours: null, cents: null }; }), ctx);
    expect(m).toContain("Not included:\n* Packing household belongings");
    expect(m).not.toMatch(/storage|unpacking/i);
  });
  it("switches the price sentence when the pricing changes", () => {
    const m = renderMessage(make("local_fixed", (x) => { x.pricing.mode = "hourly"; }), ctx);
    expect(m).toContain("at an hourly rate of $140 including GST");
    expect(m).not.toContain("fixed price");
  });
  it("blocks discounts and deposits that make no sense", () => {
    expect(checkQuote(make("local_fixed", (x) => { x.pricing.discount = { type: "percent", value: 100, label: "" }; }), TODAY).join()).toMatch(/more than \$0/);
    expect(checkQuote(make("local_fixed", (x) => { x.deposit = { required: true, mode: "amount", percent: 0, cents: 999900 }; }), TODAY).join()).toMatch(/more than the total/);
  });
});

describe("long-distance and shared loads", () => {
  const far = booking({ price: { cents: null, provisional: false }, stops: [{ ...booking().stops[0] }, { ...booking().stops[1], address: "5 Queen Street, Auckland" }] });
  it("picks the right template for the trip", () => {
    expect(suggestKind(far)).toBe("long_distance");
    expect(suggestKind(booking())).toBe("local_fixed");
    expect(suggestKind(booking({ service: "hourly" }))).toBe("local_hourly");
    expect(suggestKind(booking({ service: "helpers" }))).toBe("labour");
    expect(suggestKind(booking({ stops: [far.stops[0], { ...far.stops[1], address: "1 A St, Timaru" }] }))).toBe("regional");
  });
  it("shows collection and delivery dates and windows", () => {
    const i = make("long_distance", (x) => {
      x.pricing.fixedCents = 450000;
      Object.assign(x.schedule, { dateTo: "2027-01-16", timeMode: "window", time: "09:00", timeTo: "10:00", deliveryFrom: "2027-01-18", deliveryTo: "2027-01-20", deliveryTime: "11:00", deliveryTimeTo: "13:00" });
    }, far);
    const m = renderMessage(i, ctx);
    expect(m).toContain("* Collection: Friday 15 January 2027 to Saturday 16 January 2027");
    expect(m).toContain("* Proposed collection time: Arrival between 9:00–10:00 am");
    expect(m).toContain("* Estimated delivery: Monday 18 January 2027 to Wednesday 20 January 2027, 11:00 am–1:00 pm (estimated)");
    expect(m).toContain("* Dedicated truck service");
    expect(m).not.toContain("Reserved load volume");
    expect(m).toContain("A deposit of $1,350"); // 30% for long-distance
    expect(checkQuote(i, TODAY)).toEqual([]);
  });
  it("sells reserved space, not a truck, on a shared load", () => {
    const i = make("shared_load", (x) => { x.pricing.fixedCents = 120000; }, far);
    const m = renderMessage(i, ctx);
    expect(m).toContain("* Reserved truck space of 16 m³");
    expect(m).not.toContain("20 m³");
    expect(m).toContain("discounted shared-load rate of $1,200 including GST");
    i.reservedM3 = null;
    expect(checkQuote(i, TODAY).join()).toMatch(/truck space reserved/);
  });
});

describe("labour only", () => {
  it("has no truck and its own equipment wording", () => {
    const i = make("labour", () => {}, booking({ service: "helpers", details: { helpers: 1, hours: 2 }, stops: [{ ...booking().stops[0], kind: "job" }] }));
    const m = renderMessage(i, ctx);
    expect(m).toContain("* One professional mover\n");
    expect(m).toContain("* Loading and unloading");
    expect(m).not.toContain(EQUIPMENT);
    expect(m).toContain("at an hourly rate of $65");
    expect(checkQuote(i, TODAY)).toEqual([]);
  });
});

describe("wording rules", () => {
  it("only mentions a tail lift the truck has, and handles several trucks", () => {
    const m = renderMessage(make("local_fixed", (x) => { x.vehicles = [{ ...x.vehicles[0], tailLift: false }]; }), ctx);
    expect(m).toContain("* 20 m³ truck\n");
    expect(m).not.toContain("tail lift");
    const two = renderMessage(make("local_fixed", (x) => { x.vehicles = [x.vehicles[0], x.vehicles[0], { ...x.vehicles[0], capacityM3: null, tailLift: false }]; }), ctx);
    expect(two).toContain("* Two 20 m³ trucks equipped with a hydraulic tail lift\n* Truck\n");
    expect(vehicleLine({ vehicleId: null, name: "", type: "", capacityM3: 20, tailLift: true, equipment: "", qty: 1 })).toBe("20 m³ truck equipped with a hydraulic tail lift");
  });
  it("offers every start time option, none of them required", () => {
    const line = (mode: QuoteInput["schedule"]["timeMode"], o = {}) => /start time: (.*)/.exec(renderMessage(make("local_fixed", (x) => { Object.assign(x.schedule, { timeMode: mode, ...o }); }), ctx))?.[1];
    expect(line("exact")).toBe("9:00 am");
    expect(line("estimated")).toBe("About 9:00 am (estimated)");
    expect(line("window", { timeTo: "10:00" })).toBe("Arrival between 9:00–10:00 am");
    expect(line("flexible")).toBe("Flexible");
    expect(line("tbc")).toBe("To be confirmed");
    expect(line("hidden")).toBeUndefined();
    for (const m of ["flexible", "tbc", "hidden"] as const) expect(checkQuote(make("local_fixed", (x) => { x.schedule.timeMode = m; x.schedule.time = ""; }), TODAY)).toEqual([]);
    expect(clockText("00:15")).toBe("12:15 am"); expect(windowText("11:00", "13:00")).toBe("11:00 am–1:00 pm");
  });
  it("leaves out deposit instructions when there's no deposit", () => {
    expect(renderMessage(make("local_fixed", (x) => { x.deposit.required = false; }), ctx)).not.toMatch(/deposit/i);
  });
  it("doesn't list the same thing twice", () => {
    const m = renderMessage(make("local_fixed", (x) => { x.inclusions = ["standard furniture protection", "Piano trolley"]; x.body = x.body.replace("* {{core_services}}", "* Loading, transportation and unloading"); }), ctx);
    expect(m.match(/furniture protection/gi)).toHaveLength(1);
    expect(m.match(/unloading/gi)).toHaveLength(1);
    expect(m).toContain("* Piano trolley");
  });
  it("notices when an edited message no longer matches the quote", () => {
    const i = make("local_fixed");
    i.edited = { text: "Hi Aroha, $980 all up.", base: renderMessage(i, ctx) };
    expect(checkMessage(i, ctx)).toEqual([]);
    i.pricing.fixedCents = 120000;
    expect(checkMessage(i, ctx).join()).toMatch(/changed after you edited/);
  });
});

describe("what the customer can see", () => {
  it("has no truck names or internal notes", () => {
    const i = make("local_fixed", (x) => { x.internalNote = "Fuel cost 180, margin low"; });
    const o = customerOffer(i, { ...ctx, reference: "SAM-1", customerName: "Aroha Smith", requested: "Friday", validUntil: "2027-01-12", sentOn: TODAY });
    expect(JSON.stringify(o)).not.toMatch(/Blackie|margin|0000-4000/);
    expect(o.team).toEqual(["20 m³ truck equipped with a hydraulic tail lift", "2 professional movers", "Dedicated truck service"]);
  });
  it("expires after its last day", () => {
    expect(liveStatus({ status: "sent", valid_until: TODAY }, TODAY)).toBe("sent");
    expect(liveStatus({ status: "viewed", valid_until: "2026-12-28" }, TODAY)).toBe("expired");
    expect(liveStatus({ status: "accepted", valid_until: "2026-12-28" }, TODAY)).toBe("accepted");
  });
});

it("fills in the customer's packing request and picks a truck that fits", () => {
  const i = make("local_hourly", () => {}, booking({ service: "hourly", volume_m3: 25, details: { movers: 2, hours: 4, packing: true, packers: 2, packingHours: 3 } }));
  expect(i.services.packing).toMatchObject({ on: true, mode: "own_rate", rateCents: 13000, hours: 3 });
  expect(i.vehicles[0].name).toBe("Big Blue");
});
it("keeps the job details when staff change template", () => {
  const a = make("local_fixed", (x) => { x.movers = 3; x.pricing.fixedCents = 77700; });
  const b = applyTemplate(a, make("regional"));
  expect(b).toMatchObject({ kind: "regional", movers: 3 });
  expect(b.pricing.fixedCents).toBe(77700);
});
it("fills gaps in saved settings", () => {
  const s = mergeQuoteSettings({ general: { validDays: 30 }, instant: { review: { heavy: true } } });
  expect(s.general).toMatchObject({ validDays: 30, signature: "Sweet as Mover" });
  expect(s.instant.review).toMatchObject({ heavy: true, outsideTowns: true });
});
