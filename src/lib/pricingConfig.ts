import { fixedPrice, settings } from "./settings";

type Rates = Record<string, number | null>; // keys "1".."4" = number of movers
export type PricingConfig = {
  depositPercent: number;
  gstNote: string;
  hourly: {
    rates: { standard: Rates; premium: Rates };
    minimumHours: number;
    incrementMinutes: number;
    suggestedHoursByBedrooms: Record<string, number>;
    packingPerPackerCentsPerHour: number | null;
    suppliesCents: number | null;
  };
  helpers: { perHelperCentsPerHour: number | null; minHelpers: number; maxHelpers: number; minimumHours: number; incrementMinutes: number };
  fixed: {
    crewRateCentsPerHour: number; handlingHoursPerM3: number; minutesPerLeg: number; yardMinutes: number;
    accessMinutesPerFlag: number; heavyItemMinutes: number; minimumHours: number; incrementMinutes: number;
    quoteValidDays: number; sameDayNeedsReview: boolean;
  };
};

export const DEFAULT_PRICING: PricingConfig = JSON.parse(
  JSON.stringify({
    depositPercent: settings.depositPercent,
    gstNote: settings.gstNote,
    hourly: settings.hourly,
    helpers: settings.helpers,
    fixed: fixedPrice,
  }),
);

/** Deep-merge saved settings over defaults so new fields always have a value. */
export function mergePricing(saved: unknown): PricingConfig {
  const merge = (a: unknown, b: unknown): unknown => {
    if (b === undefined) return a;
    if (a && typeof a === "object" && !Array.isArray(a) && b && typeof b === "object" && !Array.isArray(b)) {
      const out: Record<string, unknown> = { ...(a as Record<string, unknown>) };
      for (const [k, v] of Object.entries(b as Record<string, unknown>)) out[k] = merge(out[k], v);
      return out;
    }
    return b;
  };
  return merge(DEFAULT_PRICING, saved ?? {}) as PricingConfig;
}
