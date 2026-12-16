import { describe, expect, it } from "vitest";
import { areaOf, tripType } from "../src/lib/tripDistance";
import { fixedEstimate, longDistance } from "../src/lib/pricing";

describe("trip distance", () => {
  it("knows the Christchurch area", () => {
    for (const a of ["39 Mathers Road, Hoon Hay, Christchurch", "3B The Oval, Hillmorton, Christchurch 8024", "2 Talc Lane, Rolleston", "12 smith st riccarton christchurch", "1 High Street, Rangiora 7400, New Zealand"]) expect(areaOf(a)).toBe("local");
  });
  it("reads the town from the end, not a street or suburb that shares its name", () => {
    expect(areaOf("10 Wellington Street, Phillipstown, Christchurch")).toBe("local");
    expect(areaOf("5 Christchurch Street, Hamilton")).toBe("north");
    expect(areaOf("1 Holden Way, Palmerston North")).toBe("north");
    expect(areaOf("1 Tiger Street, Palmerston")).toBe("south");
    expect(areaOf("1 Bank Street, Whangārei")).toBe("north");
  });
  it("sorts trips into local, long-distance and inter-island", () => {
    const chch = "1 A Street, Christchurch";
    expect(tripType([chch, "2 B Street, Rolleston"])).toEqual({ far: false, interIsland: false, unknown: false });
    expect(tripType([chch, "2 B Street, Dunedin"])).toEqual({ far: true, interIsland: false, unknown: false });
    expect(tripType([chch, "2 B Street, Rototuna, Hamilton"])).toEqual({ far: true, interIsland: true, unknown: false });
    expect(tripType([chch, "2 B Street"])).toEqual({ far: false, interIsland: false, unknown: true });
    expect(tripType([chch, ""]).unknown).toBe(false);
  });
  it("takes every price off a long-distance estimate", () => {
    const e = longDistance(fixedEstimate({ volumeM3: 10, stops: 2, accessFlags: 0, heavyItems: 0, customUnknown: false }));
    expect([e.totalCents, e.depositCents, e.balanceCents, e.needsQuote]).toEqual([null, null, null, true]);
    expect(e.lines.every((l) => l.cents === null)).toBe(true);
  });
});
