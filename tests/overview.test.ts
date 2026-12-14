import { describe, expect, it } from "vitest";
import { buildOverview, relativeDay, type OvBooking } from "../src/lib/admin/overview";

const b = (o: Partial<OvBooking>): OvBooking => ({
  id: Math.random().toString(36), reference: "SAM-X", service: "hourly", status: "confirmed", is_test: true,
  move_date: "2027-02-15", start_time: "8:00 am", created_at: "2027-02-01T00:00:00Z", hold_expires_at: null,
  customers: { full_name: "A B", phone: "021" }, quote_versions: [{ version: 1, total_cents: 56000, kind: "hourly_estimate" }],
  booking_stops: [], ...o,
});

describe("overview", () => {
  it("counts, sorts today's jobs and flags unassigned jobs", () => {
    const today = "2027-02-15"; // a Monday
    const late = b({ id: "late", start_time: "1:00 pm" });
    const early = b({ id: "early", start_time: "7:30 am" });
    const ov = buildOverview(
      [late, early, b({ id: "new", status: "request", move_date: "2027-03-01" }), b({ id: "x", status: "cancelled" })],
      [{ booking_id: "early", kind: "job", vehicles: { name: "Truck 1" }, staff: null }],
      today,
    );
    expect(ov.todayJobs.map((j) => j.booking.id)).toEqual(["early", "late"]);
    expect(ov.todayJobs[0].crew).toEqual(["Truck 1"]);
    expect(ov.stats).toMatchObject({ newRequests: 1, jobsThisWeek: 2, bookedValue30: 112000 });
    expect(ov.attention[0]).toMatchObject({ tone: "red" });
    expect(ov.attention.find((a) => a.booking.id === "early")).toBeUndefined();
  });
  it("labels days", () => {
    expect(relativeDay("2027-02-16", "2027-02-15")).toBe("Tomorrow");
    expect(relativeDay(null, "2027-02-15")).toBe("No date");
  });
});
