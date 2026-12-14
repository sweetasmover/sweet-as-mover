"use server";
import { updateTag } from "next/cache";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { DEFAULT_PRICING, type PricingConfig } from "@/lib/pricingConfig";

export type SaveState = { ok?: boolean; error?: string };

const money = (v: FormDataEntryValue | null): number | null => {
  const s = String(v ?? "").trim();
  if (s === "") return null; // blank = not priced (shown as "price on request", never $0)
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0 || n > 100000) throw new Error("Prices must be between $0 and $100,000");
  return Math.round(n * 100);
};
const num = (v: FormDataEntryValue | null, min: number, max: number, label: string): number => {
  const n = Number(String(v ?? "").trim());
  if (!Number.isFinite(n) || n < min || n > max) throw new Error(`${label} must be between ${min} and ${max}`);
  return n;
};

/** Saves a NEW version of the rates. Quotes already given keep the rates they were made with. */
export async function savePricing(_: SaveState, f: FormData): Promise<SaveState> {
  const me = await requireOffice();
  if (!["owner", "admin"].includes(me.role)) return { error: "Only the owner or an admin can change prices." };
  try {
    const movers = ["1", "2", "3", "4"];
    const cfg: PricingConfig = {
      depositPercent: num(f.get("depositPercent"), 0, 100, "Deposit"),
      gstNote: String(f.get("gstNote") ?? "").trim().slice(0, 200) || DEFAULT_PRICING.gstNote,
      hourly: {
        rates: {
          standard: Object.fromEntries(movers.map((m) => [m, money(f.get(`standard_${m}`))])),
          premium: Object.fromEntries(movers.map((m) => [m, money(f.get(`premium_${m}`))])),
        },
        minimumHours: num(f.get("hourlyMin"), 0, 12, "Minimum hours"),
        incrementMinutes: num(f.get("hourlyInc"), 1, 60, "Increment"),
        suggestedHoursByBedrooms: Object.fromEntries(["0", "1", "2", "3", "4", "5"].map((b) => [b, num(f.get(`beds_${b}`), 0.5, 24, "Suggested hours")])),
        packingPerPackerCentsPerHour: money(f.get("packingRate")),
        suppliesCents: money(f.get("supplies")),
      },
      helpers: {
        perHelperCentsPerHour: money(f.get("helperRate")),
        minHelpers: 1, maxHelpers: 4,
        minimumHours: num(f.get("helperMin"), 0, 12, "Helper minimum hours"),
        incrementMinutes: num(f.get("helperInc"), 1, 60, "Helper increment"),
      },
      fixed: {
        crewRateCentsPerHour: money(f.get("fixedRate")) ?? DEFAULT_PRICING.fixed.crewRateCentsPerHour,
        handlingHoursPerM3: num(f.get("handling"), 0, 5, "Handling hours per m³"),
        minutesPerLeg: num(f.get("perLeg"), 0, 600, "Minutes per leg"),
        yardMinutes: num(f.get("yard"), 0, 600, "Yard minutes"),
        accessMinutesPerFlag: num(f.get("access"), 0, 240, "Access minutes"),
        heavyItemMinutes: num(f.get("heavy"), 0, 240, "Heavy item minutes"),
        minimumHours: num(f.get("fixedMin"), 0, 12, "Fixed minimum hours"),
        incrementMinutes: num(f.get("fixedInc"), 1, 60, "Fixed increment"),
        quoteValidDays: num(f.get("validDays"), 1, 90, "Quote validity"),
        sameDayNeedsReview: f.get("sameDay") === "on",
      },
    };
    const note = String(f.get("note") ?? "").trim().slice(0, 300);
    const sb = await userClient();
    const { error } = await sb.from("price_settings").insert({ settings: cfg, note: note || null, created_by: me.userId });
    if (error) return { error: "Couldn't save. Check you have owner or admin access." };
    updateTag("pricing");
    return { ok: true };
  } catch (e) {
    return { error: (e as Error).message };
  }
}
