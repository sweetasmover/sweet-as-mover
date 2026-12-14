import { describe, expect, it } from "vitest";
import { billableHours, helperEstimate, hourlyEstimate } from "../src/lib/pricing";
import { formatNZD } from "../src/lib/settings";

const base = { tier: "standard" as const, movers: 2 as const, packing: false, packers: 1, packingHours: 1, supplies: false };

describe("hourly pricing", () => {
  it("4 hours at $140 = $560, 20% deposit $112, balance $448 (brief acceptance test)", () => {
    const e = hourlyEstimate({ ...base, hours: 4 });
    expect(e.totalCents).toBe(56000);
    expect(e.depositCents).toBe(11200);
    expect(e.balanceCents).toBe(44800);
  });
  it("applies the 1-hour minimum and 15-minute increments", () => {
    expect(billableHours(0.5, 1, 15)).toBe(1);
    expect(billableHours(1.1, 1, 15)).toBe(1.25);
    expect(billableHours(2.25, 1, 15)).toBe(2.25);
  });
  it("never shows an unpriced option as $0", () => {
    const e = hourlyEstimate({ ...base, tier: "premium", hours: 3 });
    expect(e.needsQuote).toBe(true);
    expect(e.totalCents).toBeNull();
    expect(formatNZD(e.totalCents)).toBe("–");
  });
  it("unpriced supplies make the whole estimate a quote request", () => {
    expect(hourlyEstimate({ ...base, hours: 3, packing: true, supplies: true }).needsQuote).toBe(true);
  });
});

describe("helper pricing", () => {
  it("2 helpers × 3 h at $65 = $390", () => {
    expect(helperEstimate({ helpers: 2, hours: 3, packing: false }).totalCents).toBe(39000);
  });
});
