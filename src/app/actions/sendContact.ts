"use server";
import { createClient } from "@supabase/supabase-js";
import { contactErrors, looksLikeSpam, CONTACT_TOPICS, type ContactInput } from "@/lib/contact";
import { sendEmail } from "@/lib/email";
import { getSite } from "@/lib/getSite";
import { hasSupabase, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "@/lib/supabase/env";

export type ContactState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

export async function sendContact(_: ContactState, f: FormData): Promise<ContactState> {
  const c: ContactInput = {
    name: String(f.get("name") ?? "").slice(0, 120), email: String(f.get("email") ?? "").trim().toLowerCase().slice(0, 200),
    phone: String(f.get("phone") ?? "").slice(0, 40), topic: String(f.get("topic") ?? "general"),
    message: String(f.get("message") ?? "").slice(0, 4100), website: String(f.get("website") ?? ""), elapsedMs: Number(f.get("elapsed") ?? 0),
  };
  const fieldErrors = contactErrors(c);
  if (Object.keys(fieldErrors).length) return { fieldErrors, error: "Please check the highlighted fields." };
  // Quietly "succeed" for bots so they don't retry.
  if (looksLikeSpam(c)) return { ok: true };
  if (!hasSupabase()) return { error: "Messages can't be sent right now. Please call or email us instead." };

  const site = await getSite();
  const topic = CONTACT_TOPICS.find((t) => t.value === c.topic)?.label ?? "General question";
  const sent = await sendEmail({
    to: site.email, replyTo: c.email,
    subject: `Website message: ${topic} from ${c.name.trim()}`,
    text: `${c.message.trim()}\n\n---\nFrom: ${c.name.trim()}\nEmail: ${c.email}\nPhone: ${c.phone.trim() || "not given"}\nTopic: ${topic}\n\nReply to this email to answer them directly.`,
  });
  const sb = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { persistSession: false } });
  const { error } = await sb.rpc("submit_contact_message", { p: { name: c.name, email: c.email, phone: c.phone, topic: c.topic, message: c.message, email_status: sent ? "sent" : "held" } });
  if (error) {
    if (/too_many/.test(error.message)) return { error: "You've sent a few messages already. Please wait 10 minutes, or give us a call." };
    // If the email went out, the message still reached the office.
    return sent ? { ok: true } : { error: "Sorry, your message didn't send. Please try again, or call us." };
  }
  return { ok: true };
}
