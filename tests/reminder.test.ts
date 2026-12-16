import { describe as suite, expect, it } from "vitest";
import { balanceReminder } from "../src/lib/bookingEmails";
import { reminderAlert } from "../src/lib/officeAlert";
import { reminderDue } from "../src/lib/xero/reminder";

suite("balance reminders", () => {
  it("waits until the day after it's due", () => {
    expect(reminderDue("2027-01-20", "2027-01-20", [])).toBeNull();
    expect(reminderDue("2027-01-20", "2027-01-21", [])).toBe(1);
  });
  it("offers only the latest when some were missed", () => expect(reminderDue("2027-01-20", "2027-02-20", [])).toBe(14));
  it("never stacks, repeats or crowds reminders", () => {
    expect(reminderDue("2027-01-20", "2027-01-27", [{ days_overdue: 1, decidedOn: null }])).toBeNull();
    expect(reminderDue("2027-01-20", "2027-01-27", [{ days_overdue: 1, decidedOn: "2027-01-26" }])).toBeNull();
    expect(reminderDue("2027-01-20", "2027-01-27", [{ days_overdue: 1, decidedOn: "2027-01-21" }])).toBe(7);
    expect(reminderDue("2027-01-20", "2027-03-27", [{ days_overdue: 14, decidedOn: "2027-02-04" }])).toBeNull();
  });
  it("asks only for what's left, and tells the office nothing was sent", () => {
    const facts = { reference: "SAM-F-1", service: "fixed", details: {}, phone: "", moveDate: "2027-01-20", startTime: "9:00 am", stops: [], totalCents: 100000, invoicedCents: 100000 };
    const m = balanceReminder("Jo <b>Test</b>", facts, { leftCents: 30000, paidCents: 50000, dueDate: "2027-01-20", number: "INV-1", url: null, note: "Thanks." }, { phone: "021" });
    for (const x of ["Hi Jo", "$300", "Paid so far: $500", "Wednesday 20 January 2027", "INV-1"]) expect(m.text).toContain(x);
    expect(m.html).not.toContain("<b>Test</b>");
    const a = reminderAlert([{ name: "Jo", number: "INV-1", leftCents: 30000, daysLate: 1 }], "https://x.nz/");
    expect(a.subject).toBe("1 payment reminder waiting for your OK");
    expect(a.text).toContain("Nothing has been sent");
    expect(a.text).toContain("https://x.nz/admin/reminders");
  });
});
