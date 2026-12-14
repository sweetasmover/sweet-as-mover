import "server-only";

/**
 * Email goes out only when switched on in Vercel: EMAIL_SENDING=on, plus RESEND_API_KEY and EMAIL_FROM
 * (e.g. "Sweet as Mover <info@sweetasmover.co.nz>", on a domain verified in Resend). Until then nothing is sent.
 */
export function emailReady(): boolean {
  return process.env.EMAIL_SENDING === "on" && !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM;
}

export async function sendEmail(m: { to: string; subject: string; text: string; replyTo?: string }): Promise<boolean> {
  if (!emailReady()) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [m.to], subject: m.subject, text: m.text, ...(m.replyTo ? { reply_to: m.replyTo } : {}) }),
      signal: AbortSignal.timeout(8000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
