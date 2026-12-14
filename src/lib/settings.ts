// Demo settings pending owner approval. Not live rates.
// Money is stored in integer cents.
export const DEMO_MODE = true;

export const settings = {
  currency: "NZD",
  timezone: "Pacific/Auckland",
  hourly: {
    standardTwoMoversCentsPerHour: 14000, // $140/h, 2 movers + truck (demo)
    minimumHours: 1,
    incrementMinutes: 15,
  },
  helpers: {
    perHelperCentsPerHour: 6500 as number | null, // $65/h per helper (owner, 14 Dec 2026). GST treatment to confirm
    minHelpers: 1,
    maxHelpers: 4,
  },
  depositPercent: 20,
} as const;

export function formatNZD(cents: number | null | undefined): string {
  if (cents == null) return "–";
  return new Intl.NumberFormat("en-NZ", { style: "currency", currency: "NZD", minimumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100);
}

export const contact = {
  phoneDisplay: "021 049 0731",
  phoneHref: "tel:+64210490731",
  email: "info@sweetasmover.co.nz",
  address: "25/12 Symes Road, Wigram, Christchurch",
} as const;
