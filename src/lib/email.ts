import "server-only";
import { cache } from "react";
import { accessFor, getLink, hasGoogleConfig } from "./google/calendar";
import { buildMime } from "./google/mime";

/** Where new bookings and enquiries are announced. */
export const OFFICE_EMAIL = (process.env.OFFICE_ALERT_EMAIL || "info@sweetasmover.co.nz").trim();
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://sweet-as-mover.vercel.app";

const switchedOn = () => process.env.EMAIL_SENDING === "on" && hasGoogleConfig();
const mailLink = cache(async () => {
  const link = switchedOn() ? await getLink() : null;
  return link?.can_send_mail ? link : null;
});

/**
 * Email is sent from the company Google account the office connected (Calendar > Google Calendar), which must have
 * allowed sending, and only while EMAIL_SENDING=on in Vercel. Until then nothing is sent.
 */
export const emailReady = async (): Promise<boolean> => !!(await mailLink().catch(() => null));

export async function sendEmail(m: { to: string; subject: string; text: string; html?: string; replyTo?: string }): Promise<boolean> {
  try {
    const link = await mailLink();
    if (!link) return false;
    const token = await accessFor(link);
    if (!token) return false;
    const res = await fetch("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ raw: Buffer.from(buildMime({ ...m, from: link.account_email, fromName: "Sweet as Mover" })).toString("base64url") }),
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
    });
    if (!res.ok) console.error("Email not sent: Gmail answered", res.status, ((await res.json().catch(() => null)) as { error?: { message?: string } } | null)?.error?.message ?? "");
    return res.ok;
  } catch (e) {
    console.error("Email not sent:", (e as Error).name);
    return false;
  }
}
