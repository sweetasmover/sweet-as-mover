// The quotation email to the customer, and the alert to the office when they answer. Pure (no network).
import { formatNZDate } from "../dates";
import { esc, layout, oneLine, type BuiltEmail } from "../emailLayout";
import { formatNZD } from "../settings";
import { optionName } from "./catalogue";
import type { CustomerOffer } from "./present";

export type OfferLink = { option: number; url: string; offer: CustomerOffer };
export const priceLabel = (o: Pick<CustomerOffer, "hourly" | "hourlyCents" | "totalCents">) =>
  o.hourly ? `${formatNZD(o.hourlyCents)} per hour${o.totalCents != null ? `, about ${formatNZD(o.totalCents)}` : ""}` : formatNZD(o.totalCents);

/** The message as staff wrote it, then a button to the secure page. Other options sent at the same time are listed underneath. */
export function quoteEmail(main: OfferLink, others: OfferLink[], office: { phone: string }, again = false): BuiltEmail {
  const { offer: o } = main;
  const valid = `This quotation is valid until ${formatNZDate(o.validUntil)}.`;
  const options = others.length ? [main, ...others] : [];
  const text = [
    o.message, "", `View and accept your quote: ${main.url}`, valid,
    ...(options.length ? ["", "Your options:", ...options.map((x) => `- ${optionName(x.option)}${x.offer.title ? `, ${x.offer.title}` : ""}: ${priceLabel(x.offer)} including GST. ${x.url}`)] : []),
    "", `Questions? Reply to this email or call ${office.phone}.`,
  ].join("\n");
  const p = 'style="margin:0 0 14px;font-size:16px;line-height:1.55"';
  const body = o.message.split(/\n{2,}/).map((para) => {
    const rows = para.split("\n");
    let html = "", list: string[] = [], plain: string[] = [];
    const flushText = () => { if (plain.length) html += `<p ${p}>${plain.map(esc).join("<br>")}</p>`; plain = []; };
    const flushList = () => { if (list.length) html += `<ul style="margin:-8px 0 14px;padding-left:22px;font-size:16px;line-height:1.55">${list.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`; list = []; };
    for (const r of rows) {
      const b = /^\s*[*•-]\s+(.*)$/.exec(r);
      if (b) { flushText(); list.push(b[1]); } else { flushList(); plain.push(r); }
    }
    flushText(); flushList();
    return html;
  }).join("\n");
  const button = (url: string, label: string) => `<a href="${esc(url)}" style="display:inline-block;background:#f58a07;color:#111;font-size:17px;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:999px">${label}</a>`;
  const html = `<!doctype html><html lang="en-NZ"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="max-width:600px;margin:0 auto;padding:24px 16px">
<div style="background:#fff;border-radius:12px;border-top:5px solid #0b74b8;padding:24px">
${body}
${options.length ? `<p ${p}><strong>Your options</strong></p><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;line-height:1.5;margin-bottom:18px">${options.map((x) => `<tr><td style="padding:10px 0;border-top:1px solid #e5e5e5"><strong>${optionName(x.option)}</strong>${x.offer.title ? `<br>${esc(x.offer.title)}` : ""}<br>${esc(x.offer.team.slice(0, 2).join(", "))}</td><td style="padding:10px 0;border-top:1px solid #e5e5e5;text-align:right;vertical-align:top"><strong>${priceLabel(x.offer)}</strong><br><a href="${esc(x.url)}" style="color:#0b74b8">View</a></td></tr>`).join("")}</table>` : ""}
<p style="margin:20px 0 12px">${button(main.url, "View and accept your quote")}</p>
<p style="margin:0;font-size:14px;color:#595959">${esc(valid)}</p>
</div>
<p style="margin:16px 4px;font-size:13px;line-height:1.5;color:#595959">Questions? Reply to this email or call ${esc(office.phone)}. The link above is private to you. Quote reference ${esc(o.reference)}.</p>
</div></body></html>`;
  return { subject: `${again ? "Reminder: y" : "Y"}our quote from Sweet as Mover (${o.reference})`, text, html };
}

export function answerAlert(a: { accepted: boolean; reference: string; name: string; option: number; price: string; note: string; depositCents: number | null; isTest: boolean }, siteUrl: string): BuiltEmail {
  const what = a.accepted ? "accepted" : "declined";
  return {
    subject: `${a.isTest ? "TEST: " : ""}${oneLine(a.name)} ${what} your quote (${a.reference})`,
    ...layout({
      heading: `Quote ${what}`,
      intro: a.accepted ? `${oneLine(a.name)} accepted ${optionName(a.option)}. The booking isn't confirmed yet: that's still yours to do.` : `${oneLine(a.name)} declined ${optionName(a.option)}.`,
      rows: [["Price", a.price], ["Deposit", a.depositCents ? formatNZD(a.depositCents) : a.accepted ? "None asked for" : ""], ["Comment", a.note], ["Ref", a.reference]],
      box: a.accepted ? { title: "Next step", lines: [a.depositCents ? "Send the deposit invoice from the booking. It confirms itself once it's paid." : "Check the date and crew, then confirm the booking."] } : undefined,
      button: { label: "Open the booking", url: `${siteUrl.replace(/\/$/, "")}/admin/bookings/${encodeURIComponent(a.reference)}` },
      footer: "Sent by your website to the office only.",
    }),
  };
}
