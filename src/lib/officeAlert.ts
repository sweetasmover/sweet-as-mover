// Builds the "new booking" and "new message" emails for the office. Pure (no network), so it can be tested on its own.
import type { RequestInput } from "./booking/schema";
import { formatNZDate } from "./dates";
import { formatNZD } from "./settings";

export type OfficeEmail = { subject: string; text: string; html: string };
type Row = [label: string, value: string];

const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const base = (siteUrl: string) => siteUrl.replace(/\/$/, "");

function whenText(w: RequestInput["when"]): string {
  if (w.mode === "asap") return "As soon as possible";
  const day = w.mode === "between" ? `Any day ${formatNZDate(w.date)} to ${formatNZDate(w.dateTo)}` : w.mode === "flexible" ? `Flexible, around ${formatNZDate(w.date)}` : formatNZDate(w.date);
  return w.time ? `${day}, ${w.time}` : day;
}

/** Customer text is escaped here, so nothing typed into a form can add links or markup to the email. */
function layout(o: { heading: string; intro: string; rows: Row[]; checks?: string[]; button: string; url: string; footer: string }): Pick<OfficeEmail, "text" | "html"> {
  const rows = o.rows.filter(([, v]) => v.trim());
  const text = [
    o.heading, o.intro, "", ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(o.checks?.length ? ["", "Check before confirming:", ...o.checks.map((c) => `- ${c}`)] : []),
    "", `${o.button}: ${o.url}`, "", o.footer,
  ].join("\n");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<div style="background:#fff;border-radius:12px;padding:24px">
<h1 style="margin:0;font-size:22px;line-height:1.3">${esc(o.heading)}</h1>
<p style="margin:8px 0 20px;font-size:16px;line-height:1.5">${esc(o.intro)}</p>
<p style="margin:0 0 24px"><a href="${esc(o.url)}" style="display:inline-block;background:#f58a07;color:#111;font-size:17px;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:999px">${esc(o.button)}</a></p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;line-height:1.5">
${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid #e5e5e5;color:#595959;vertical-align:top;width:90px">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid #e5e5e5;vertical-align:top">${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("\n")}
</table>
${o.checks?.length ? `<div style="margin-top:20px;background:#fff6dd;border-radius:8px;padding:14px 16px;font-size:15px;line-height:1.5"><strong>Check before confirming</strong><br>${o.checks.map(esc).join("<br>")}</div>` : ""}
</div>
<p style="margin:16px 4px;font-size:13px;line-height:1.5;color:#595959">${esc(o.footer)}</p>
</div></body></html>`;
  return { text, html };
}

const REPLY = "Reply to this email to answer the customer directly.";
const SERVICE = { fixed: "Fixed price", hourly: "Hourly move", helpers: "Helper hire" } as const;

export function bookingAlert(b: { reference: string; isTest: boolean; totalCents: number | null; reviewReasons: string[]; itemCount?: number }, r: RequestInput, siteUrl: string): OfficeEmail {
  const name = oneLine(r.contact.name);
  const price = b.totalCents == null ? "Needs a quote from you" : `${formatNZD(b.totalCents)} (estimate, not confirmed yet)`;
  const route: Row[] = r.service === "helpers"
    ? [["Address", oneLine(r.address)]]
    : r.stops.map((s): Row => [s.kind === "pickup" ? "From" : "To", oneLine(s.address)]);
  const job = r.service === "helpers" ? `${r.helpers} helper${r.helpers === 1 ? "" : "s"}, ${r.hours} hours${r.packing ? ", with packing" : ""}`
    : r.service === "hourly" ? `${r.movers} mover${r.movers === 1 ? "" : "s"} and a truck, ${r.hours} hours${r.packing ? ", with packing" : ""}`
    : b.itemCount ? `${b.itemCount} item${b.itemCount === 1 ? "" : "s"}` : "";
  return {
    subject: `${b.isTest ? "TEST: " : ""}New booking request from ${name} (${b.reference})`,
    ...layout({
      heading: `${SERVICE[r.service]} request from ${name}`,
      intro: b.isTest ? "This is a test booking. The site isn't taking live bookings yet." : "A customer is waiting for you to confirm this booking.",
      rows: [["Date", whenText(r.when)], ...route, ["Job", job], ["Price", price], ["Phone", oneLine(r.contact.phone)], ["Email", r.contact.email], ["Notes", r.contact.notes], ["Ref", b.reference]],
      checks: b.reviewReasons,
      button: "Review and approve", url: `${base(siteUrl)}/admin/bookings/${encodeURIComponent(b.reference)}`,
      footer: REPLY,
    }),
  };
}

export function messageAlert(m: { id: string | null; name: string; email: string; phone: string; topic: string; message: string }, siteUrl: string): OfficeEmail {
  const name = oneLine(m.name);
  return {
    subject: `New enquiry from ${name}: ${m.topic}`,
    ...layout({
      heading: `New enquiry from ${name}`, intro: m.topic,
      rows: [["Message", m.message.trim()], ["Phone", oneLine(m.phone)], ["Email", m.email]],
      button: "Open in SAM Office", url: `${base(siteUrl)}/admin/messages${m.id ? `?m=${m.id}` : ""}`,
      footer: REPLY,
    }),
  };
}
