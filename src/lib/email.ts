import "server-only";

/**
 * Email goes out only when switched on in Vercel: EMAIL_SENDING=on, plus RESEND_API_KEY and EMAIL_FROM
 * (e.g. "Sweet as Mover <info@sweetasmover.co.nz>", on a domain verified in Resend). Until then nothing is sent.
 */
// Tolerates stray spaces or quotes from pasting the key into Vercel.
const API_KEY = (process.env.RESEND_API_KEY ?? "").trim().replace(/^["']|["']$/g, "");

export function emailReady(): boolean {
  return process.env.EMAIL_SENDING === "on" && !!API_KEY && !!process.env.EMAIL_FROM;
}

/** Where new bookings and enquiries are announced. */
export const OFFICE_EMAIL = (process.env.OFFICE_ALERT_EMAIL || "info@sweetasmover.co.nz").trim();
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://sweet-as-mover.vercel.app";

export async function sendEmail(m: { to: string; subject: string; text: string; html?: string; replyTo?: string }): Promise<boolean> {
  if (!emailReady()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [m.to], subject: m.subject, text: m.text, ...(m.html ? { html: m.html } : {}), ...(m.replyTo ? { reply_to: m.replyTo } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) console.error("Email not sent: Resend answered", res.status, ((await res.json().catch(() => null)) as { message?: string } | null)?.message ?? "");
    return res.ok;
  } catch (e) {
    console.error("Email not sent:", (e as Error).name);
    return false;
  }
}
