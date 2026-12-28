"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { OFFICE_EMAIL, SITE_URL, emailReady, sendEmail } from "@/lib/email";
import { adminClient } from "@/lib/supabase/admin";
import { userClient } from "@/lib/supabase/server";
import { TERMS_VERSION } from "@/lib/terms";
import { answerAlert, priceLabel } from "@/lib/quotes/emails";
import { offerByToken } from "@/lib/quotes/server";

export type AnswerState = { error?: string };
const tokenOf = z.string().regex(/^[\w-]{32}$/);
const SORRY: Record<string, string> = {
  expired: "This quotation has expired. Please contact us and we'll send you an up-to-date one.",
  closed: "This quotation has already been answered or replaced. Refresh the page to see where it's up to.",
  booking_closed: "Your booking has moved on since this quotation was sent. Please contact us and we'll help.",
  other_accepted: "You've already accepted another option. Please contact us if you'd like to change it.",
};

/** Called by the page itself once it's open, so email scanners and link previews don't count as the customer reading it. */
export async function markViewed(token: string): Promise<void> {
  const t = tokenOf.safeParse(token);
  if (!t.success) return;
  // Staff opening the link to check it don't count either.
  const { data } = await (await userClient()).auth.getClaims();
  if (data?.claims?.sub) return;
  const sb = adminClient();
  const { data: row } = await sb.from("quote_offers").update({ status: "viewed", viewed_at: new Date().toISOString() }).eq("token", t.data).eq("status", "sent").select("id, booking_id, option_no, version").maybeSingle();
  if (row) await sb.from("audit_events").insert({ booking_id: row.booking_id, event: "quote_viewed", data: { by: "Customer", offer: row.id, option: row.option_no, version: row.version } });
}

export async function answerQuote(_: AnswerState, f: FormData): Promise<AnswerState> {
  const token = tokenOf.safeParse(f.get("token"));
  if (!token.success) return { error: "This link isn't complete. Please open it again from our message." };
  const accept = f.get("answer") === "accept";
  const name = String(f.get("name") ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
  const note = String(f.get("note") ?? "").trim().slice(0, 1000);
  if (accept && name.length < 2) return { error: "Please type your full name to accept." };
  if (accept && f.get("terms") !== "on") return { error: "Please tick that you agree to the terms and conditions." };
  const p = await offerByToken(token.data);
  if (!p) return { error: "We couldn't find this quotation. Please contact us." };
  const { data, error } = await adminClient().rpc("answer_quote_offer", {
    p_id: p.row.id, p_accept: accept, p_name: name || p.row.offer.customerName, p_note: note, p_terms: accept ? TERMS_VERSION : null, p_via: "online", p_actor: null,
  });
  if (error) { console.error("answer_quote_offer failed", error.message); return { error: "Sorry, that didn't save. Please try again or call us." }; }
  if (data !== "ok") return { error: SORRY[String(data)] ?? "This quotation can't be answered online. Please contact us." };
  // Only the first answer is announced; the answer itself is already safe if the email fails.
  if (["sent", "viewed"].includes(p.row.status) && await emailReady()) {
    await sendEmail({ to: OFFICE_EMAIL, ...answerAlert({ accepted: accept, reference: p.row.offer.reference, name: name || p.row.offer.customerName, option: p.row.option_no, price: `${priceLabel(p.row.offer)} including GST`, note, depositCents: p.row.offer.depositCents, isTest: p.isTest }, SITE_URL) });
  }
  revalidatePath(`/quotation/${token.data}`);
  return {};
}
