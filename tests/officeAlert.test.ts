import { describe, expect, it } from "vitest";
import { bookingAlert, messageAlert } from "../src/lib/officeAlert";
import { safeNext } from "../src/lib/admin/next";
import { requestSchema } from "../src/lib/booking/schema";

const request = requestSchema.parse({
  service: "fixed", termsAccepted: true, qty: {}, custom: [],
  stops: [
    { kind: "pickup", address: "1 Test Street, Riccarton", property: "House", stairs: "none", lift: false },
    { kind: "dropoff", address: "2 Sample Road, Wigram", property: "House", stairs: "none", lift: false },
  ],
  when: { mode: "between", date: "2027-01-11", dateTo: "2027-01-15", time: "8:00 am", flexible: true },
  contact: { name: "Jo <b>Test</b>", email: "jo@example.com", phone: "021 000 0000", notes: '<a href="https://bad.example">x</a>' },
});
const booking = { reference: "SAM-Q-ABC123", isTest: false, totalCents: 28000, reviewReasons: ["Heavy or special items"], itemCount: 3 };

describe("office alert emails", () => {
  it("links straight to the booking and shows the key facts", () => {
    const m = bookingAlert(booking, request, "https://site.test/");
    expect(m.html).toContain('href="https://site.test/admin/bookings/SAM-Q-ABC123"');
    for (const s of ["https://site.test/admin/bookings/SAM-Q-ABC123", "1 Test Street, Riccarton", "2 Sample Road, Wigram", "$280", "021 000 0000", "3 items", "Heavy or special items"]) expect(m.text).toContain(s);
    expect(m.subject).not.toContain("TEST:");
    expect(bookingAlert({ ...booking, isTest: true, totalCents: null }, request, "https://site.test").subject).toMatch(/^TEST: /);
  });
  it("escapes what the customer typed", () => {
    const { html } = bookingAlert(booking, request, "https://site.test");
    expect(html).not.toContain("<b>Test</b>");
    expect(html).not.toContain('<a href="https://bad.example"');
  });
  it("links to the message and keeps the subject on one line", () => {
    const m = messageAlert({ id: "7f9c2a10-1111-4222-8333-444455556666", name: "Jo\nBcc: x", email: "jo@example.com", phone: "", topic: "General question", message: "Hi" }, "https://site.test");
    expect(m.text).toContain("/admin/messages?m=7f9c2a10-1111-4222-8333-444455556666");
    expect(m.subject).not.toContain("\n");
    expect(m.text).not.toContain("Phone:");
  });
});

describe("safeNext", () => {
  it("allows dashboard pages only", () => {
    expect(safeNext("/admin/bookings/SAM-Q-ABC123")).toBe("/admin/bookings/SAM-Q-ABC123");
    expect(safeNext("/admin/messages?m=7f9c2a10-1111-4222-8333-444455556666")).toBeTruthy();
    for (const bad of ["https://evil.example", "//evil.example", "/admin//evil.example", "/admin/../x", "/admin/login", "/admin/google/connect", "/admin/auth/callback", "/partner/jobs", "", null]) expect(safeNext(bad)).toBeNull();
  });
});
