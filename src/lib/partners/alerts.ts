import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { emailReady, sendEmail } from "../email";
import { alertRecipients, jobAlertText, type AlertOffer, type AlertPartner } from "./alertText";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://sweet-as-mover.vercel.app";

/** Partner alerts need email switched on (see lib/email.ts) and PARTNER_ALERTS=on. */
export function emailAlertsReady() {
  return emailReady() && process.env.PARTNER_ALERTS === "on";
}

/** Queues alerts for a new job offer, then sends the email ones if sending is switched on. Returns how many were queued. */
export async function queueJobAlerts(sb: SupabaseClient, offerId: string, offer: AlertOffer): Promise<number> {
  const { data: partners } = await sb.from("partners").select("id, email, mobile, regions, notify_email, notify_sms").eq("status", "approved");
  const recipients = alertRecipients((partners ?? []) as AlertPartner[], offer);
  if (!recipients.length) return 0;
  const text = jobAlertText(offer, SITE_URL, !!offer.offered_to);
  const rows = recipients.map((r) => ({
    ...r, offer_id: offerId, subject: r.channel === "email" ? text.subject : null, body: r.channel === "email" ? text.body : text.sms,
  }));
  const { data: queued } = await sb.from("partner_notifications").insert(rows).select("id, channel, recipient, subject, body");
  if (queued && emailAlertsReady()) await sendEmails(sb, queued.filter((q) => q.channel === "email"));
  return rows.length;
}

async function sendEmails(sb: SupabaseClient, rows: { id: string; recipient: string; subject: string | null; body: string }[]) {
  for (const r of rows) {
    const ok = await sendEmail({ to: r.recipient, subject: r.subject ?? "New job", text: r.body });
    await sb.from("partner_notifications").update(ok ? { status: "sent", sent_at: new Date().toISOString() } : { status: "failed", error: "send failed" }).eq("id", r.id);
  }
}
