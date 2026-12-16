// Builds the "new booking" and "new message" emails for the office. Pure (no network), so it can be tested on its own.
import type { RequestInput } from "./booking/schema";
import { jobText, layout, oneLine, routeRows, whenText, type BuiltEmail } from "./emailLayout";
import { formatNZD } from "./settings";

const REPLY = "Reply to this email to answer the customer directly.";
const base = (siteUrl: string) => siteUrl.replace(/\/$/, "");
const SERVICE = { fixed: "Fixed price", hourly: "Hourly move", helpers: "Helper hire" } as const;

export function bookingAlert(b: { reference: string; isTest: boolean; totalCents: number | null; reviewReasons: string[]; itemCount?: number }, r: RequestInput, siteUrl: string): BuiltEmail {
  const name = oneLine(r.contact.name);
  const price = b.totalCents == null ? "Needs a quote from you" : `${formatNZD(b.totalCents)} (estimate, not confirmed yet)`;
  return {
    subject: `${b.isTest ? "TEST: " : ""}New booking request from ${name} (${b.reference})`,
    ...layout({
      heading: `${SERVICE[r.service]} request from ${name}`,
      intro: b.isTest ? "This is a test booking. The site isn't taking live bookings yet." : "A customer is waiting for you to confirm this booking.",
      rows: [["Date", whenText(r.when)], ...routeRows(r), ["Job", jobText(r, b.itemCount)], ["Price", price], ["Phone", oneLine(r.contact.phone)], ["Email", r.contact.email], ["Notes", r.contact.notes], ["Ref", b.reference]],
      box: { title: "Check before confirming", lines: b.reviewReasons },
      button: { label: "Review and approve", url: `${base(siteUrl)}/admin/bookings/${encodeURIComponent(b.reference)}` },
      footer: REPLY,
    }),
  };
}

export function messageAlert(m: { id: string | null; name: string; email: string; phone: string; topic: string; message: string }, siteUrl: string): BuiltEmail {
  const name = oneLine(m.name);
  return {
    subject: `New enquiry from ${name}: ${m.topic}`,
    ...layout({
      heading: `New enquiry from ${name}`, intro: m.topic,
      rows: [["Message", m.message.trim()], ["Phone", oneLine(m.phone)], ["Email", m.email]],
      button: { label: "Open in SAM Office", url: `${base(siteUrl)}/admin/messages${m.id ? `?m=${m.id}` : ""}` },
      footer: REPLY,
    }),
  };
}
