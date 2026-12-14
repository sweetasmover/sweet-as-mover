import { describe, expect, it } from "vitest";
import { earningsSummary, route, splitOffers, type PartnerOffer } from "./summary";

const base: PartnerOffer = {
  id: "1", reference: "SAM-J-1", job_type: "fixed", region: "Christchurch", from_area: "Riccarton", to_area: "Rolleston",
  move_date: "2026-12-16", start_time: "8:00 am", est_hours: 4, movers_required: 2, volume_m3: 20, property: null, access_notes: null,
  equipment: null, payout_cents: 40000, is_direct_offer: false, status: "open", is_mine: false, assigned_at: null, started_at: null,
  completed_at: null, is_paid: false, created_at: "2026-12-14T00:00:00Z",
};
const o = (p: Partial<PartnerOffer>): PartnerOffer => ({ ...base, ...p });

describe("partner summary", () => {
  it("splits offers into available, upcoming and completed", () => {
    const s = splitOffers([
      o({ id: "a", move_date: "2026-12-20" }), o({ id: "b", move_date: "2026-12-15" }),
      o({ id: "c", is_mine: true, status: "assigned" }), o({ id: "d", is_mine: true, status: "completed" }),
    ]);
    expect(s.available.map((x) => x.id)).toEqual(["b", "a"]);
    expect(s.upcoming.map((x) => x.id)).toEqual(["c"]);
    expect(s.completed.map((x) => x.id)).toEqual(["d"]);
  });
  it("totals earnings by week and payment", () => {
    const offers = [
      o({ id: "w", is_mine: true, status: "completed", completed_at: "2026-12-15T03:00:00Z", payout_cents: 30000 }),
      o({ id: "p", is_mine: true, status: "completed", completed_at: "2026-12-01T03:00:00Z", payout_cents: 20000, is_paid: true }),
      o({ id: "x", is_mine: true, status: "assigned", payout_cents: 99900 }),
    ];
    expect(earningsSummary(offers, "2026-12-16")).toEqual({ weekCents: 30000, unpaidCents: 30000, paidCents: 20000, completedCount: 2 });
  });
  it("formats routes", () => {
    expect(route(base)).toBe("Riccarton → Rolleston");
    expect(route({ from_area: "Hornby", to_area: null })).toBe("Hornby");
  });
});
