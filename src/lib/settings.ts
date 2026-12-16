// Default rates, approved by the owner for launch on 17 Dec 2026. Rates saved in SAM Office override these.
// Money is stored in integer cents. `null` means "not priced yet": never show it as $0.

export const settings = {
  currency: "NZD",
  timezone: "Pacific/Auckland",
  gstNote: "Prices include GST",
  hourly: {
    // Rate per hour for truck + crew, by tier and number of movers.
    rates: {
      standard: { 1: null, 2: 14000, 3: null, 4: null },
      premium: { 1: null, 2: null, 3: null, 4: null },
    } as Record<"standard" | "premium", Record<1 | 2 | 3 | 4, number | null>>,
    minimumHours: 1,
    incrementMinutes: 15,
    // Labelled example durations until travel/handling data is calibrated.
    suggestedHoursByBedrooms: { 0: 2, 1: 2.5, 2: 3.5, 3: 4.5, 4: 6, 5: 7.5 } as Record<number, number>,
    packingPerPackerCentsPerHour: 6500 as number | null,
    suppliesCents: null as number | null,
  },
  helpers: {
    perHelperCentsPerHour: 6500 as number | null, // $65/h per helper (owner, 14 Dec 2026)
    minHelpers: 1,
    maxHelpers: 4,
    minimumHours: 1,
    incrementMinutes: 15,
  },
  depositPercent: 20,
} as const;

export const contact = {
  phoneDisplay: "021 049 0731",
  phoneHref: "tel:+64210490731",
  email: "info@sweetasmover.co.nz",
  address: "25/12 Symes Road, Wigram, Christchurch",
} as const;

export function formatNZD(cents: number | null | undefined): string {
  if (cents == null) return "–";
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export function formatHours(h: number): string {
  const whole = Math.floor(h);
  const mins = Math.round((h - whole) * 60);
  if (mins === 0) return `${whole} hour${whole === 1 ? "" : "s"}`;
  return `${whole} h ${mins} min`;
}

// Fixed price model (approved for launch 17 Dec 2026). Every fixed quote is provisional
// and needs office review until tested against 30–50 completed jobs.
export const fixedPrice = {
  crewRateCentsPerHour: 14000, // truck + 2 movers, same as Standard hourly
  handlingHoursPerM3: 0.3, // load + unload time per m³
  minutesPerLeg: 25, // drive time per leg between stops (no maps yet)
  yardMinutes: 40, // yard -> first stop + last stop -> yard, counted once
  accessMinutesPerFlag: 15, // stairs, long walk or tricky truck access, per stop
  heavyItemMinutes: 15,
  minimumHours: 1,
  incrementMinutes: 15,
  quoteValidDays: 14,
  sameDayNeedsReview: true,
} as const;
