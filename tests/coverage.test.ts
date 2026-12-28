import { describe, expect, it } from "vitest";
import { decideCoverage, straightKm } from "../src/lib/quotes/coverage";
import { DEFAULT_INSTANT } from "../src/lib/quotes/defaults";
import type { InstantSettings } from "../src/lib/quotes/schema";

const s = (o: Partial<InstantSettings> = {}, review = {}): InstantSettings => ({ ...DEFAULT_INSTANT, ...o, review: { ...DEFAULT_INSTANT.review, ...review } });
const CHCH = ["1 Riccarton Road, Christchurch", "2 High Street, Rangiora"];
const near = { baseKm: [8, 30], driveKm: 35 };
const none = { baseKm: [null, null], driveKm: null };

describe("instant quotation coverage", () => {
  it("measures distance", () => expect(straightKm({ lat: -43.532, lng: 172.636 }, { lat: -36.85, lng: 174.76 })).toBeGreaterThan(740));
  it("gives an instant price when both addresses are inside", () => expect(decideCoverage(s(), "fixed", CHCH, near, {}, [])).toEqual({ instant: true, far: false, reasons: [] }));
  it("needs both the collection and the delivery inside the radius", () => {
    expect(decideCoverage(s({ radiusKm: 20 }), "fixed", CHCH, near, {}, []).instant).toBe(false);
    expect(decideCoverage(s({ radiusKm: 20 }), "fixed", CHCH, { baseKm: [30, 8], driveKm: 35 }, {}, []).reasons[0]).toMatch(/20 km instant quote area/);
    expect(decideCoverage(s({ radiusKm: 31 }), "fixed", CHCH, near, {}, []).instant).toBe(true);
  });
  it("limits the length of the trip", () => expect(decideCoverage(s({ maxDriveKm: 30 }), "hourly", CHCH, near, {}, []).reasons[0]).toMatch(/35 km is over the 30 km/));
  it("keeps the town rule when nothing can be measured", () => {
    const akl = [CHCH[0], "5 Queen Street, Auckland"];
    expect(decideCoverage(s(), "fixed", CHCH, none, {}, []).instant).toBe(true);
    expect(decideCoverage(s({}, { outsideTowns: false }), "fixed", akl, none, {}, []).reasons[0]).toMatch(/Inter-island/);
    expect(decideCoverage(s({}, { unmeasured: true }), "fixed", CHCH, none, {}, []).instant).toBe(false);
  });
  it("lets an admin open up towns further out", () => {
    const ash = [CHCH[0], "1 East Street, Ashburton"], m = { baseKm: [8, 80], driveKm: 90 };
    expect(decideCoverage(s({ radiusKm: 100, maxDriveKm: 120 }), "fixed", ash, m, {}, []).instant).toBe(false);
    expect(decideCoverage(s({ radiusKm: 100, maxDriveKm: 120 }, { outsideTowns: false }), "fixed", ash, m, {}, []).instant).toBe(true);
  });
  it("can be switched off, or limited to some move types", () => {
    expect(decideCoverage(s({ enabled: false }), "fixed", CHCH, near, {}, []).instant).toBe(false);
    expect(decideCoverage(s({ moveTypes: ["hourly"] }), "fixed", CHCH, near, {}, []).instant).toBe(false);
  });
  it("applies the manual review conditions and truck types", () => {
    const f = { sameDay: true, access: true, heavy: true, highValue: true, unknownItems: true, volumeM3: 25 };
    expect(decideCoverage(s(), "fixed", CHCH, near, f, []).instant).toBe(true);
    expect(decideCoverage(s({}, { sameDay: true, access: true, heavy: true, highValue: true, unknownItems: true, maxVolumeM3: 20 }), "fixed", CHCH, near, f, []).reasons).toHaveLength(6);
    const trucks = [{ vehicle_type: "Box truck", capacity_m3: 20 }];
    expect(decideCoverage(s({ vehicleTypes: ["Box truck"] }), "fixed", CHCH, near, f, trucks).instant).toBe(false);
    expect(decideCoverage(s({ vehicleTypes: ["Box truck"] }), "fixed", CHCH, near, { volumeM3: 18 }, trucks).instant).toBe(true);
  });
});
