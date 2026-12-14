import { describe, expect, it } from "vitest";
import { dollarsToCents, newOfferReference, unpaidByPartner } from "./dispatch";

describe("dispatch helpers", () => {
  it("makes readable references", () => {
    expect(newOfferReference(() => 0)).toBe("SAM-J-222222");
    expect(newOfferReference()).toMatch(/^SAM-J-[2-9A-HJ-NP-Z]{6}$/);
  });
  it("parses dollar amounts", () => {
    expect(dollarsToCents("$1,234.50")).toBe(123450);
    expect(dollarsToCents("420")).toBe(42000);
    expect(dollarsToCents("")).toBeNull();
    expect(dollarsToCents("12.345")).toBeNull();
    expect(dollarsToCents("-5")).toBeNull();
  });
  it("groups unpaid completed jobs by partner", () => {
    const g = unpaidByPartner([
      { id: "1", partner_id: "a", payout_cents: 100, status: "completed", payout_id: null },
      { id: "2", partner_id: "a", payout_cents: 200, status: "completed", payout_id: null },
      { id: "3", partner_id: "b", payout_cents: 500, status: "completed", payout_id: null },
      { id: "4", partner_id: "b", payout_cents: 500, status: "completed", payout_id: "paid" },
      { id: "5", partner_id: "b", payout_cents: 500, status: "assigned", payout_id: null },
    ]);
    expect(g).toEqual([{ partnerId: "b", jobIds: ["3"], totalCents: 500 }, { partnerId: "a", jobIds: ["1", "2"], totalCents: 300 }]);
  });
});
