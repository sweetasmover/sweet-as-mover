import { describe, expect, it } from "vitest";
import { alertRecipients, jobAlertText, type AlertPartner } from "./alertText";

const p = (id: string, regions: string[], extra: Partial<AlertPartner> = {}): AlertPartner =>
  ({ id, email: `${id}@example.nz`, mobile: "0211234567", regions, notify_email: true, notify_sms: false, ...extra });
const offer = { reference: "SAM-J-ABC234", region: "Christchurch", from_area: "Riccarton", to_area: "Rolleston", move_date: "2026-12-16", start_time: "8:00 am", payout_cents: 42000, offered_to: null };

describe("job alerts", () => {
  it("targets partners serving the region, by their chosen channels", () => {
    const r = alertRecipients([p("a", ["Christchurch"]), p("b", ["Auckland"]), p("c", ["Nationwide"], { notify_sms: true }), p("d", ["Christchurch"], { notify_email: false })], offer);
    expect(r).toEqual([
      { partner_id: "a", channel: "email", recipient: "a@example.nz" },
      { partner_id: "c", channel: "email", recipient: "c@example.nz" },
      { partner_id: "c", channel: "sms", recipient: "0211234567" },
    ]);
  });
  it("sends a direct offer only to that partner", () => {
    expect(alertRecipients([p("a", ["Christchurch"]), p("b", ["Auckland"])], { ...offer, offered_to: "b" }).map((x) => x.partner_id)).toEqual(["b"]);
  });
  it("writes a clear alert with no customer details", () => {
    const t = jobAlertText(offer, "https://example.nz/", false);
    expect(t.subject).toBe("New job: Riccarton to Rolleston, $420");
    expect(t.body).toContain("https://example.nz/partner/jobs");
    expect(t.body).toContain("Wednesday 16 December 2026, 8:00 am");
  });
});
