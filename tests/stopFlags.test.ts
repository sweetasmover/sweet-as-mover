import { describe, expect, it } from "vitest";
import { stopFlags } from "../src/lib/booking/stops";
import { stopSchema } from "../src/lib/booking/schema";

describe("access restrictions", () => {
  it("turns ticked restrictions into flags for the office", () => {
    expect(stopFlags({ stairs: "None", lift: false, restrictions: ["narrow_street", "power_lines"] })).toEqual(["narrow street", "low power lines"]);
    expect(stopFlags({ stairs: "1 flight", lift: false, restrictions: ["long_walk"] })).toEqual(["stairs", "long walk"]);
  });
  it("still reads forms sent before the list existed", () => {
    expect(stopFlags({ stairs: "None", lift: false, walk: "Over 30 m", parking: "Hard to park or no truck access" })).toEqual(["long walk", "tricky truck access"]);
  });
  it("rejects unknown restrictions", () => {
    const stop = { kind: "pickup", address: "12 Example St", property: "House", stairs: "None", lift: false };
    expect(stopSchema.safeParse({ ...stop, restrictions: ["steep_driveway"] }).success).toBe(true);
    expect(stopSchema.safeParse({ ...stop, restrictions: ["helipad"] }).success).toBe(false);
  });
});
