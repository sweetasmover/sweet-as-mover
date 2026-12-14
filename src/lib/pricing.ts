import { settings } from "./settings";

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

export function depositFor(totalCents: number, percent = settings.depositPercent): number {
  return Math.round((totalCents * percent) / 100);
}

function finish(lines: Line[]): Estimate {
  const needsQuote = lines.some((l) => l.cents == null);
  const totalCents = needsQuote ? null : lines.reduce((s, l) => s + (l.cents ?? 0), 0);
  const depositCents = totalCents == null ? null : depositFor(totalCents);
  const balanceCents = totalCents == null || depositCents == null ? null : totalCents - depositCents;
  return { lines, totalCents, depositCents, balanceCents, needsQuote };
}

export function helperEstimate(input: { helpers: number; hours: number; packing: boolean }): Estimate {
  const cfg = settings.helpers;
  const hours = billableHours(input.hours, cfg.minimumHours, cfg.incrementMinutes);
  const rate = cfg.perHelperCentsPerHour;
  const cents = rate == null ? null : Math.round(rate * input.helpers * hours);
  return finish([
    {
      label: `${input.helpers} helper${input.helpers === 1 ? "" : "s"} × ${hours} h${input.packing ? " (incl. packing)" : ""}`,
      cents,
    },
  ]);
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

export function hourlyEstimate(input: HourlyInput): Estimate {
  const cfg = settings.hourly;
  const hours = billableHours(input.hours, cfg.minimumHours, cfg.incrementMinutes);
  const rate = cfg.rates[input.tier][input.movers];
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
  return finish(lines);
}
