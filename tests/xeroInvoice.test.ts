import { describe as suite, expect, it } from "vitest";
import { bookingConfirmed, invoiceEmail } from "../src/lib/bookingEmails";
import { amountFor, describe, dueDate, suggestFor, type InvoiceFacts } from "../src/lib/xero/invoice";

const facts: InvoiceFacts = {
  reference: "SAM-Q-ABC123", service: "fixed", details: {}, phone: "021 000 0000", moveDate: "2027-01-20", startTime: "9:00 am", totalCents: 290000, invoicedCents: 0,
  stops: [{ kind: "pickup", address: "1 Test Street, Christchurch" }, { kind: "dropoff", address: "2 <b>Sample</b> Road, Hamilton" }],
};
const base = { service: "fixed", interIsland: false, moveDate: "2027-01-20", totalCents: 90000, repeat: false };

suite("invoice amounts and dates", () => {
  it("works out 30% of $2,900 and the balance after it", () => {
    expect(amountFor({ kind: "deposit", percent: 30 }, 290000, 0)).toBe(87000);
    expect(amountFor({ kind: "balance", percent: 100 }, 290000, 87000)).toBe(203000);
    expect(amountFor({ kind: "balance", percent: 100 }, 290000, 290000)).toBeNull();
    expect(amountFor({ kind: "deposit", percent: 20 }, null, 0)).toBeNull();
  });
  it("never makes a deposit due after moving day, or in the past", () => {
    expect(dueDate({ kind: "deposit", due_days: 3 }, "2026-12-30", "2027-01-20")).toBe("2027-01-02");
    expect(dueDate({ kind: "deposit", due_days: 3 }, "2027-01-19", "2027-01-20")).toBe("2027-01-20");
    expect(dueDate({ kind: "deposit", due_days: 3 }, "2027-01-21", "2027-01-20")).toBe("2027-01-21");
    expect(dueDate({ kind: "balance", due_days: 7 }, "2027-01-19", "2027-01-20")).toBe("2027-01-26");
  });
  it("suggests the owner's deposit rules", () => {
    const s = (o: object) => suggestFor({ ...base, ...o }, "2026-12-17").useFor;
    expect(s({})).toBe("standard");
    expect(s({ interIsland: true, repeat: true })).toBe("inter_island");
    expect(s({ repeat: true })).toBeNull();
    expect(s({ totalCents: 28000 })).toBeNull();
    expect(s({ service: "helpers" })).toBe("up_front");
    expect(s({ moveDate: "2026-12-19" })).toBe("up_front");
  });
  it("fills in the wording and drops anything it doesn't know", () => {
    const d = describe({ percent: 30, description: "{percent}% deposit for {service}\n{addresses}\n{date} | {time}\nTotal {total} {nonsense}" }, facts);
    for (const x of ["30% deposit for Furniture moving service", "Collection address:\n1 Test Street", "Delivery address:", "Wednesday 20 January 2027 | 9:00 am", "Total $2,900"]) expect(d).toContain(x);
    expect(d).not.toContain("{");
  });
});

suite("booking emails", () => {
  it("asks for the deposit without claiming the booking is confirmed", () => {
    const m = invoiceEmail("Jo Test", facts, { kind: "deposit", amountCents: 87000, dueDate: "2027-01-02", number: "INV-0060", url: "https://in.xero.com/abc", note: "Held for you." }, { phone: "021" });
    for (const x of ["Hi Jo, please pay the deposit of $870", "INV-0060", "https://in.xero.com/abc", "Held for you."]) expect(m.text).toContain(x);
    expect(m.text).not.toContain("is confirmed (");
    expect(m.html).not.toContain("<b>Sample</b>");
  });
  it("confirms with or without a payment", () => {
    expect(bookingConfirmed("Jo", facts, 0, { phone: "021" }).text).not.toContain("Paid:");
    const paid = bookingConfirmed("Jo", facts, 87000, { phone: "021" }).text;
    for (const x of ["we've received your payment", "Paid: $870", "Left to pay: $2,030"]) expect(paid).toContain(x);
  });
});
