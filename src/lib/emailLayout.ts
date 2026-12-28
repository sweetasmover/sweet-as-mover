// Shared look for emails sent by the website. Pure (no network).
import type { RequestInput } from "./booking/schema";
import { formatNZDate } from "./dates";

export type BuiltEmail = { subject: string; text: string; html: string };
export type Row = [label: string, value: string];

export const oneLine = (s: string) => s.replace(/\s+/g, " ").trim();
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function routeRows(r: RequestInput): Row[] {
  return r.service === "helpers" ? [["Address", oneLine(r.address)]] : r.stops.map((s): Row => [s.kind === "pickup" ? "From" : "To", oneLine(s.address)]);
}

export function jobText(r: RequestInput, itemCount?: number): string {
  if (r.service === "helpers") return `${r.helpers} helper${r.helpers === 1 ? "" : "s"}, ${r.hours} hours${r.packing ? ", with packing" : ""}`;
  if (r.service === "hourly") return `${r.movers} mover${r.movers === 1 ? "" : "s"} and a truck, ${r.hours} hours${r.packing ? ", with packing" : ""}`;
  return itemCount ? `${itemCount} item${itemCount === 1 ? "" : "s"}` : "";
}

export function whenText(w: RequestInput["when"]): string {
  if (w.mode === "asap") return "As soon as possible";
  const day = w.mode === "between" ? `Any day ${formatNZDate(w.date)} to ${formatNZDate(w.dateTo)}` : w.mode === "flexible" ? `Flexible, around ${formatNZDate(w.date)}` : formatNZDate(w.date);
  return w.time ? `${day}, ${w.time}` : day;
}

/** Customer text is escaped here, so nothing typed into a form can add links or markup to the email. */
export function layout(o: { heading: string; intro: string; rows: Row[]; box?: { title: string; lines: string[] }; button?: { label: string; url: string }; footer: string }): Pick<BuiltEmail, "text" | "html"> {
  const rows = o.rows.filter(([, v]) => v.trim());
  const text = [
    o.heading, o.intro, "", ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(o.box?.lines.length ? ["", `${o.box.title}:`, ...o.box.lines.map((c) => `- ${c}`)] : []),
    ...(o.button ? ["", `${o.button.label}: ${o.button.url}`] : []), "", o.footer,
  ].join("\n");
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#111">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<div style="background:#fff;border-radius:12px;padding:24px">
<h1 style="margin:0;font-size:22px;line-height:1.3">${esc(o.heading)}</h1>
<p style="margin:8px 0 20px;font-size:16px;line-height:1.5">${esc(o.intro)}</p>
${o.button ? `<p style="margin:0 0 24px"><a href="${esc(o.button.url)}" style="display:inline-block;background:#f58a07;color:#111;font-size:17px;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:999px">${esc(o.button.label)}</a></p>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;font-size:15px;line-height:1.5">
${rows.map(([k, v]) => `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid #e5e5e5;color:#595959;vertical-align:top;width:90px">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid #e5e5e5;vertical-align:top">${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("\n")}
</table>
${o.box?.lines.length ? `<div style="margin-top:20px;background:#fff6dd;border-radius:8px;padding:14px 16px;font-size:15px;line-height:1.5"><strong>${esc(o.box.title)}</strong><br>${o.box.lines.map(esc).join("<br>")}</div>` : ""}
</div>
<p style="margin:16px 4px;font-size:13px;line-height:1.5;color:#595959">${esc(o.footer)}</p>
</div></body></html>`;
  return { text, html };
}
