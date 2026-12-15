import { describe, expect, it } from "vitest";
import { whenSchema } from "../src/lib/booking/schema";

const base = { time: "8:00 am", flexible: false };

describe("moving date choices", () => {
  it("accepts ASAP with no date", () => {
    expect(whenSchema.safeParse({ ...base, mode: "asap", date: "" }).success).toBe(true);
  });
  it("needs a date for specific and flexible", () => {
    expect(whenSchema.safeParse({ ...base, mode: "specific", date: "" }).success).toBe(false);
    expect(whenSchema.safeParse({ ...base, mode: "flexible", date: "" }).success).toBe(false);
    expect(whenSchema.safeParse({ ...base, mode: "flexible", date: "2027-02-15" }).success).toBe(true);
  });
  it("needs a valid range for between", () => {
    expect(whenSchema.safeParse({ ...base, mode: "between", date: "2027-02-15", dateTo: "" }).success).toBe(false);
    expect(whenSchema.safeParse({ ...base, mode: "between", date: "2027-02-15", dateTo: "2027-02-10" }).success).toBe(false);
    expect(whenSchema.safeParse({ ...base, mode: "between", date: "2027-02-15", dateTo: "2027-02-19" }).success).toBe(true);
  });
  it("treats forms without a mode as a specific date", () => {
    const r = whenSchema.safeParse({ ...base, date: "2027-02-15" });
    expect(r.success && r.data.mode).toBe("specific");
  });
});
