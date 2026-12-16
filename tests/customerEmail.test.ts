import { describe, expect, it } from "vitest";
import { customerReceipt } from "../src/lib/customerEmail";
import { requestSchema } from "../src/lib/booking/schema";

const make = (contact: object = {}, address = "1 Test Street, Riccarton") => requestSchema.parse({
  service: "helpers", helpers: 2, hours: 2, packing: false, address,
  when: { mode: "specific", date: "2027-01-20", time: "8:00 am", flexible: false },
  contact: { name: "Māia Test", email: "maia@example.com", phone: "021 000 0000", notes: "SECRET NOTE", ...contact },
});
const office = { phone: "021 049 0731", email: "info@example.com" };
const b = { reference: "SAM-H-ABC123", totalCents: 26000, priceNote: "Prices include GST" };

describe("customer receipt email", () => {
  it("shows the key facts and says it isn't confirmed", () => {
    const m = customerReceipt(b, make(), office);
    for (const s of ["Hi Māia,", "SAM-H-ABC123", "1 Test Street, Riccarton", "$260 (Prices include GST)", "isn't a confirmed booking yet", "don't pay anything yet", "021 049 0731"]) expect(m.text).toContain(s);
    expect(m.html).not.toContain("<a ");
    expect(m.text).not.toContain("/admin");
  });
  it("can't be used to send someone a message or link", () => {
    const m = customerReceipt(b, make({ name: "win-cash.example.com now" }, "Claim at http://bad.example today"), office);
    for (const s of ["bad.example", "win-cash", "SECRET NOTE"]) expect(m.text + m.html + m.subject).not.toContain(s);
    expect(m.text).toContain("Hi, here's");
  });
  it("doesn't show $0 when there is no price", () => {
    const m = customerReceipt({ ...b, totalCents: null }, make(), office);
    expect(m.text).toContain("We'll confirm your price");
    expect(m.text).not.toContain("$0");
  });
});
