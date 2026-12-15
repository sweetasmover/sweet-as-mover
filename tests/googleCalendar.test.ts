import { describe, expect, it } from "vitest";
import { bookingToEvent, eventIdFor, showsOnCalendar, type CalendarBooking } from "../src/lib/google/bookingEvent";

const base: CalendarBooking = {
  id: "0f8c2a4e-1b2c-4d5e-8f90-a1b2c3d4e5f6",
  reference: "SAM-Q-1042",
  service: "fixed",
  status: "confirmed",
  is_test: false,
  move_date: "2027-02-15",
  start_time: "8:00 am",
  date_flexible: false,
  details: { hoursEstimate: 4.5 },
  volume_m3: "18.25",
  notes: "Piano in lounge",
  high_value_items: null,
  customer: { full_name: "Aroha Example", phone: "021 000 0000" },
  stops: [
    { position: 2, kind: "dropoff", address: "8 Sample Rd, Rolleston", stairs: "one flight" },
    { position: 1, kind: "pickup", address: "12 Example St, Riccarton", parking: "street" },
  ],
  jobs: [],
};
const SITE = "https://example.test/";

describe("Google Calendar events", () => {
  it("only posts confirmed (and later) bookings that have a date", () => {
    for (const status of ["request", "needs_review", "quoted", "held", "cancelled", "expired"]) {
      expect(bookingToEvent({ ...base, status }, SITE)).toBeNull();
    }
    for (const status of ["confirmed", "in_progress", "completed"]) expect(showsOnCalendar({ status, move_date: "2027-02-15" })).toBe(true);
    expect(bookingToEvent({ ...base, move_date: null }, SITE)).toBeNull();
  });

  it("uses a stable Google-safe id per booking", () => {
    const id = eventIdFor(base.id);
    expect(id).toMatch(/^[a-v0-9]{5,1024}$/);
    expect(bookingToEvent(base, SITE)!.id).toBe(id);
  });

  it("uses the requested start plus the estimate in Auckland time (daylight saving)", () => {
    const ev = bookingToEvent(base, SITE)!;
    expect(ev.start).toEqual({ dateTime: "2027-02-14T19:00:00.000Z", timeZone: "Pacific/Auckland" });
    expect(ev.end.dateTime).toBe("2027-02-14T23:30:00.000Z");
    expect(ev.summary).toBe("Fixed move · Aroha Example");
    expect(ev.location).toBe("12 Example St, Riccarton");
    expect(ev.colorId).toBe("10");
  });

  it("uses the assigned crew and truck time when there is one", () => {
    const ev = bookingToEvent({
      ...base,
      jobs: [
        { during: '["2027-02-14 20:00:00+00","2027-02-15 01:00:00+00")', vehicle: "Big Blue" },
        { during: '["2027-02-14 20:00:00+00","2027-02-15 01:00:00+00")', staff: "Mike" },
        { during: '["2027-02-14 20:00:00+00","2027-02-15 01:00:00+00")', staff: "Tom" },
      ],
    }, SITE)!;
    expect(ev.start.dateTime).toBe("2027-02-14T20:00:00.000Z");
    expect(ev.end.dateTime).toBe("2027-02-15T01:00:00.000Z");
    expect(ev.description).toContain("Crew: Mike, Tom · Truck: Big Blue");
  });

  it("puts what the crew needs in the description, stops in order", () => {
    const d = bookingToEvent(base, SITE)!.description;
    expect(d).toContain("Ref SAM-Q-1042 · Confirmed");
    expect(d).toContain("Customer: Aroha Example · 021 000 0000");
    expect(d.indexOf("From: 12 Example St, Riccarton (parking: street)")).toBeLessThan(d.indexOf("To: 8 Sample Rd, Rolleston (stairs: one flight)"));
    expect(d).toContain("Load: about 18.3 m³");
    expect(d).toContain("Notes: Piano in lounge");
    expect(d).toContain("Crew and truck: not assigned yet");
    expect(d.endsWith("Open in SAM Office: https://example.test/admin/bookings/SAM-Q-1042")).toBe(true);
  });

  it("labels test bookings and colours finished jobs", () => {
    expect(bookingToEvent({ ...base, is_test: true }, SITE)!.summary).toBe("TEST · Fixed move · Aroha Example");
    expect(bookingToEvent({ ...base, status: "completed" }, SITE)!.colorId).toBe("8");
  });

  it("falls back to 8 am and 3 hours when details are missing", () => {
    const ev = bookingToEvent({ ...base, start_time: null, details: null, service: "helpers" }, SITE)!;
    expect(ev.start.dateTime).toBe("2027-02-14T19:00:00.000Z");
    expect(ev.end.dateTime).toBe("2027-02-14T22:00:00.000Z");
    expect(ev.summary).toBe("Helpers · Aroha Example");
  });
});
