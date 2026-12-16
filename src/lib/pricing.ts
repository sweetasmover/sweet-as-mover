import { DEFAULT_PRICING, type PricingConfig } from "./pricingConfig";

export type Line = { label: string; cents: number | null; note?: string };
export type Estimate = {
  lines: Line[];
  totalCents: number | null; // null when any line is unpriced
  depositCents: number | null;
  balanceCents: number | null;
  needsQuote: boolean;
};

/** Round hours up to the minimum and the billing increment. */
export function billableHours(hours: number, minimumHours: number, incrementMinutes: number): number {
  const h = Math.max(hours, minimumHours);
  const step = incrementMinutes / 60;
  return Math.ceil(h / step - 1e-9) * step;
}

export function depositFor(totalCents: number, percent = DEFAULT_PRICING.depositPercent): number {
  return Math.round((totalCents * percent) / 100);
}

function finish(lines: Line[], depositPercent = DEFAULT_PRICING.depositPercent): Estimate {
  const needsQuote = lines.some((l) => l.cents == null);
  const totalCents = needsQuote ? null : lines.reduce((s, l) => s + (l.cents ?? 0), 0);
  const depositCents = totalCents == null ? null : depositFor(totalCents, depositPercent);
  const balanceCents = totalCents == null || depositCents == null ? null : totalCents - depositCents;
  return { lines, totalCents, depositCents, balanceCents, needsQuote };
}

export function helperEstimate(input: { helpers: number; hours: number; packing: boolean }, pc: PricingConfig = DEFAULT_PRICING): Estimate {
  const cfg = pc.helpers;
  const hours = billableHours(input.hours, cfg.minimumHours, cfg.incrementMinutes);
  const rate = cfg.perHelperCentsPerHour;
  const cents = rate == null ? null : Math.round(rate * input.helpers * hours);
  return finish([
    {
      label: `${input.helpers} helper${input.helpers === 1 ? "" : "s"} × ${hours} h${input.packing ? " (incl. packing)" : ""}`,
      cents,
    },
  ], pc.depositPercent);
}

export type HourlyInput = {
  tier: "standard" | "premium";
  movers: 1 | 2 | 3 | 4;
  hours: number;
  packing: boolean;
  packers: number;
  packingHours: number;
  supplies: boolean;
};

export function hourlyEstimate(input: HourlyInput, pc: PricingConfig = DEFAULT_PRICING): Estimate {
  const cfg = pc.hourly;
  const hours = billableHours(input.hours, cfg.minimumHours, cfg.incrementMinutes);
  const rate = cfg.rates[input.tier]?.[String(input.movers)] ?? null;
  const lines: Line[] = [
    {
      label: `Truck and ${input.movers} mover${input.movers === 1 ? "" : "s"} × ${hours} h (estimate)`,
      cents: rate == null ? null : Math.round(rate * hours),
    },
  ];
  if (input.packing) {
    const ph = billableHours(input.packingHours, cfg.minimumHours, cfg.incrementMinutes);
    const pr = cfg.packingPerPackerCentsPerHour;
    lines.push({
      label: `Packing: ${input.packers} packer${input.packers === 1 ? "" : "s"} × ${ph} h`,
      cents: pr == null ? null : Math.round(pr * input.packers * ph),
    });
  }
  if (input.supplies) lines.push({ label: "Packing supplies", cents: cfg.suppliesCents });
  return finish(lines, pc.depositPercent);
}


export type FixedInput = { volumeM3: number; stops: number; accessFlags: number; heavyItems: number; customUnknown: boolean };

/**
 * Provisional fixed price: time-based cost of crew + truck. Travel is counted once
 * (yard legs + legs between stops), handling once (by volume). Office reviews every quote.
 */
export function fixedEstimate(i: FixedInput, pc: PricingConfig = DEFAULT_PRICING): Estimate & { hours: number; breakdown: string[] } {
  const f = pc.fixed;
  const legs = Math.max(i.stops - 1, 1);
  const travelMin = f.yardMinutes + legs * f.minutesPerLeg;
  const handlingMin = i.volumeM3 * f.handlingHoursPerM3 * 60;
  const extraMin = i.accessFlags * f.accessMinutesPerFlag + i.heavyItems * f.heavyItemMinutes;
  const hours = billableHours((travelMin + handlingMin + extraMin) / 60, f.minimumHours, f.incrementMinutes);
  const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${Math.round(m % 60)} min` : `${Math.round(m)} min`);
  const breakdown = [
    `Travel, counted once: about ${fmt(travelMin)}`,
    `Loading and unloading ${i.volumeM3} m³: about ${fmt(handlingMin)}`,
    ...(extraMin ? [`Access and heavy items: about ${fmt(extraMin)}`] : []),
  ];
  const lines: Line[] = [{ label: `Truck and 2 movers, about ${hours} h`, cents: Math.round(f.crewRateCentsPerHour * hours) }];
  return { ...finishLines(lines, pc.depositPercent), hours, breakdown };
}

/** Online rates only cover greater Christchurch, so a long trip gets no price until the office has worked it out. */
export function longDistance<T extends Estimate>(est: T): T {
  return { ...est, lines: [{ label: "Long-distance move", cents: null }], totalCents: null, depositCents: null, balanceCents: null, needsQuote: true };
}

function finishLines(lines: Line[], depositPercent: number): Estimate {
  const totalCents = lines.reduce((s, l) => s + (l.cents ?? 0), 0);
  const depositCents = depositFor(totalCents, depositPercent);
  return { lines, totalCents, depositCents, balanceCents: totalCents - depositCents, needsQuote: false };
}
