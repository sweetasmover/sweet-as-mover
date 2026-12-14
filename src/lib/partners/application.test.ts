import { describe, expect, it } from "vitest";
import { emptyApplication, emptyVehicle, stepErrors, toPayload } from "./application";

describe("partner application", () => {
  it("requires the core business details", () => {
    const a = emptyApplication();
    expect(Object.keys(stepErrors(0, a)).sort()).toEqual(["business_name", "email", "mobile", "owner_name"]);
    Object.assign(a, { business_name: "Kiwi Haul Ltd", owner_name: "Sam", mobile: "021 123 4567", email: "sam@example.co.nz" });
    expect(stepErrors(0, a)).toEqual({});
  });
  it("checks NZBN and number fields", () => {
    const a = { ...emptyApplication(), business_name: "x", owner_name: "y", mobile: "0211234567", email: "a@b.nz", nzbn: "123", years_experience: "two" };
    expect(stepErrors(0, a)).toMatchObject({ nzbn: expect.any(String), years_experience: expect.any(String) });
  });
  it("checks vehicles", () => {
    const a = emptyApplication();
    expect(stepErrors(1, a)).toEqual({});
    a.vehicles = [{ ...emptyVehicle(), capacity_m3: "lots" }];
    expect(stepErrors(1, a)).toHaveProperty("v0.capacity_m3");
    a.vehicles = [];
    expect(stepErrors(1, a)).toHaveProperty("vehicles");
  });
  it("needs areas, services and confirmations", () => {
    const a = { ...emptyApplication(), regions: [] };
    expect(Object.keys(stepErrors(2, a)).sort()).toEqual(["regions", "services"]);
    expect(Object.keys(stepErrors(3, a)).sort()).toEqual(["confirm_accurate", "confirm_documents"]);
  });
  it("builds a clean payload", () => {
    const a = { ...emptyApplication(), email: " Sam@Example.NZ ", nzbn: "9429 0000 00000", vehicles: [{ ...emptyVehicle(), registration: "abc123" }] };
    const p = toPayload(a);
    expect(p.email).toBe("sam@example.nz");
    expect(p.nzbn).toBe("942900000000" + "0");
    expect(p.vehicles[0].registration).toBe("ABC123");
    expect(p).not.toHaveProperty("confirm_accurate");
  });
});
