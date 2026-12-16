"use server";
import { createClient } from "@supabase/supabase-js";
import { contactErrors, looksLikeSpam, CONTACT_TOPICS, type ContactInput } from "@/lib/contact";
import { OFFICE_EMAIL, SITE_URL, emailReady, sendEmail } from "@/lib/email";
import { messageAlert } from "@/lib/officeAlert";
import { adminClient, hasServiceKey } from "@/lib/supabase/admin";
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

  const topic = CONTACT_TOPICS.find((t) => t.value === c.topic)?.label ?? "General question";
  const email = (id: string | null) =>
    sendEmail({ to: OFFICE_EMAIL, replyTo: c.email, ...messageAlert({ id, name: c.name, email: c.email, phone: c.phone, topic, message: c.message }, SITE_URL) });

  // Save first: the email can then link to the message, and the flood limit also protects the inbox.
  const sb = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { persistSession: false } });
  const { data: id, error } = await sb.rpc("submit_contact_message", { p: { name: c.name, email: c.email, phone: c.phone, topic: c.topic, message: c.message, email_status: "held" } });
  if (error) {
    if (/too_many/.test(error.message)) return { error: "You've sent a few messages already. Please wait 10 minutes, or give us a call." };
    // Not saved, but if the email goes out the message still reaches the office.
    return (await email(null)) ? { ok: true } : { error: "Sorry, your message didn't send. Please try again, or call us." };
  }
  if (await emailReady()) {
    const sent = await email(id as string);
    if (hasServiceKey()) await adminClient().from("contact_messages").update({ email_status: sent ? "sent" : "failed" }).eq("id", id as string);
  }
  return { ok: true };
}
