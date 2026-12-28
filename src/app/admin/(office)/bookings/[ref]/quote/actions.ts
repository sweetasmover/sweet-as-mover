"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOffice, type StaffSession } from "@/lib/admin/auth";
import { todayNZ } from "@/lib/dates";
import { sendEmail } from "@/lib/email";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";
import { adminClient } from "@/lib/supabase/admin";
import { QUOTABLE, liveStatus, optionName } from "@/lib/quotes/catalogue";
import { quoteEmail, type OfferLink } from "@/lib/quotes/emails";
import { checkMessage } from "@/lib/quotes/message";
import { checkQuote, priceQuote } from "@/lib/quotes/price";
import { inputSchema, type QuoteInput } from "@/lib/quotes/schema";
import { buildOffer, loadBookingForQuote, loadOffer, loadOffers, newToken, quoteUrl, type OfferRow } from "@/lib/quotes/server";
import { getQuoteSettings } from "@/lib/quotes/settings";

export type QuoteResult = { error?: string; problems?: string[]; id?: string; updatedAt?: string; url?: string; message?: string; smsHref?: string; emailed?: boolean };
const uuid = z.string().uuid();
const via = z.enum(["email", "sms", "link"]);
class Stop extends Error {}
const fail = (e: unknown): QuoteResult => {
  if (e instanceof Stop) return { error: e.message };
  console.error("Quote action failed", (e as Error)?.message);
  return { error: "Something went wrong. Refresh the page to see what was saved before trying again." };
};
const audit = (bookingId: string, event: string, me: StaffSession, data: Record<string, unknown>) =>
  adminClient().from("audit_events").insert({ booking_id: bookingId, actor: me.userId, event, data: { ...data, by: me.name } });

async function own(id: string): Promise<OfferRow> {
  const o = await loadOffer(uuid.parse(id));
  if (!o) throw new Stop("That quote no longer exists. Refresh the page.");
  return o;
}
async function mustSend(me: StaffSession) {
  const { general } = await getQuoteSettings();
  if (!general.officeCanSend && !["owner", "admin"].includes(me.role)) throw new Stop("Only the owner or an admin can approve and send quotes. Save it as a draft for them.");
  return general;
}
const columns = (i: QuoteInput) => { const q = priceQuote(i); return { input: i, kind: i.kind, title: i.title, total_cents: q.totalCents, hourly: q.hourly, deposit_cents: q.depositCents }; };

/** Saves a draft. The price is worked out here from the choices; no total from the browser is used. */
export async function saveQuote(a: { bookingId: string; id: string | null; updatedAt: string | null; templateId: string | null; input: unknown }): Promise<QuoteResult> {
  try {
    const me = await requireOffice();
    const p = inputSchema.safeParse(a.input);
    if (!p.success) return { error: `Please check this part of the quote: ${p.error.issues[0]?.path.join(" ") || "details"}.` };
    const sb = adminClient(), bookingId = uuid.parse(a.bookingId);
    const templateId = a.templateId ? uuid.parse(a.templateId) : null;
    if (a.id) {
      const { data } = await sb.from("quote_offers").update({ ...columns(p.data), template_id: templateId }).eq("id", uuid.parse(a.id)).eq("booking_id", bookingId).eq("status", "draft").eq("updated_at", a.updatedAt ?? "").select("id, updated_at");
      if (!data?.length) throw new Stop("Someone else changed or sent this quote while you had it open. Refresh the page.");
      return { id: data[0].id, updatedAt: data[0].updated_at };
    }
    const b = await loadBookingForQuote({ id: bookingId });
    if (!b) throw new Stop("That booking wasn't found.");
    const { data: last } = await sb.from("quote_offers").select("option_no").eq("booking_id", bookingId).order("option_no", { ascending: false }).limit(1).maybeSingle();
    const option = (last?.option_no ?? 0) + 1;
    if (option > 26) throw new Stop("This booking has too many quote options. Revise one of them instead.");
    const { data, error } = await sb.from("quote_offers").insert({ ...columns(p.data), booking_id: bookingId, option_no: option, template_id: templateId, created_by: me.userId, created_by_name: me.name }).select("id, updated_at").single();
    if (error) throw new Stop("Couldn't save the draft. Please try again.");
    await audit(bookingId, "quote_drafted", me, { offer: data.id, option });
    revalidatePath(`/admin/bookings/${b.reference}`);
    return { id: data.id, updatedAt: data.updated_at };
  } catch (e) { return fail(e); }
}

const smsFor = (template: string, name: string, phone: string, url: string) => {
  const text = template.replaceAll("{name}", name || "there").replaceAll("{link}", url);
  return `${phoneHref(phone).replace("tel:", "sms:")}?&body=${encodeURIComponent(text)}`;
};

/**
 * Sends a draft, and any other drafts of the same booking chosen with it, so the customer can compare options.
 * Everything is checked again and the customer's copy is frozen before anything leaves the building.
 */
export async function sendQuote(a: { id: string; also: string[]; via: string }): Promise<QuoteResult> {
  try {
    const me = await requireOffice();
    const general = await mustSend(me);
    const how = via.parse(a.via);
    const main = await own(a.id);
    const rows = [main, ...(await Promise.all(a.also.slice(0, 5).filter((x) => x !== a.id).map(own)))];
    const b = await loadBookingForQuote({ id: main.booking_id });
    if (!b || rows.some((r) => r.booking_id !== b.id)) throw new Stop("That booking wasn't found.");
    if (!QUOTABLE.includes(b.status)) throw new Stop("This booking is already held, confirmed or closed, so a new quote can't be sent for it.");
    if (how === "email" && !b.customer.email) throw new Stop("This customer has no email address.");
    if (how === "sms" && !b.customer.phone) throw new Stop("This customer has no phone number.");
    const today = todayNZ();
    const ready = rows.map((r) => {
      const i = inputSchema.parse(r.input);
      const label = rows.length > 1 ? `${optionName(r.option_no)}: ` : "";
      const problems = [...checkQuote(i, today), ...checkMessage(i, { staffName: i.sender || me.name, paymentInstructions: general.paymentInstructions })].map((x) => label + x);
      return { r, i, problems, offer: buildOffer(i, b, general, me), token: newToken() };
    });
    const problems = ready.flatMap((x) => x.problems);
    if (problems.length) return { problems };
    const { error } = await adminClient().rpc("send_quote_offers", {
      p: ready.map((x) => ({ id: x.r.id, updated_at: x.r.updated_at, token: x.token, offer: x.offer, total_cents: x.offer.totalCents, hourly: x.offer.hourly, deposit_cents: x.offer.depositCents, valid_until: x.offer.validUntil })),
      p_via: how, p_actor: me.userId, p_name: me.name,
    });
    if (error) throw new Stop(/not_a_draft|draft_changed/.test(error.message) ? "This quote was changed or sent while you had it open. Refresh the page." : /booking_closed/.test(error.message) ? "This booking has just been held, confirmed or closed, so the quote wasn't sent." : "The quote wasn't sent. Please try again.");
    const links: OfferLink[] = ready.map((x) => ({ option: x.r.option_no, url: quoteUrl(x.token), offer: x.offer }));
    const out: QuoteResult = { id: main.id, url: links[0].url, message: `${ready[0].offer.message}\n\nView and accept your quote: ${links[0].url}` };
    if (how === "sms") out.smsHref = smsFor(general.smsText, ready[0].i.customerFirstName, b.customer.phone, links[0].url);
    if (how === "email") {
      out.emailed = await sendEmail({ to: b.customer.email, ...quoteEmail(links[0], links.slice(1), await getSite()) });
      await audit(b.id, out.emailed ? "quote_emailed" : "quote_email_failed", me, { offer: main.id });
    }
    revalidatePath(`/admin/bookings/${b.reference}`);
    return out;
  } catch (e) { return fail(e); }
}

/** Sends the same quote again, unchanged. */
export async function resendQuote(a: { id: string; via: string }): Promise<QuoteResult> {
  try {
    const me = await requireOffice();
    const general = await mustSend(me);
    const how = via.parse(a.via);
    const o = await own(a.id);
    if (!["sent", "viewed"].includes(liveStatus(o, todayNZ())) || !o.token || !o.offer) throw new Stop("This quote is no longer open. Revise it to send a new version.");
    const b = await loadBookingForQuote({ id: o.booking_id });
    if (!b || !QUOTABLE.includes(b.status)) throw new Stop("This booking is already held, confirmed or closed.");
    const url = quoteUrl(o.token);
    const out: QuoteResult = { id: o.id, url, message: `${o.offer.message}\n\nView and accept your quote: ${url}` };
    if (how === "sms") {
      if (!b.customer.phone) throw new Stop("This customer has no phone number.");
      out.smsHref = smsFor(general.smsText, o.input.customerFirstName, b.customer.phone, url);
    }
    if (how === "email") {
      const others = (await loadOffers(b.id)).filter((x) => x.id !== o.id && x.token && x.offer && ["sent", "viewed"].includes(liveStatus(x, todayNZ())));
      out.emailed = !!b.customer.email && await sendEmail({ to: b.customer.email, ...quoteEmail({ option: o.option_no, url, offer: o.offer }, others.map((x) => ({ option: x.option_no, url: quoteUrl(x.token!), offer: x.offer! })), await getSite(), true) });
      if (!out.emailed) { await audit(b.id, "quote_email_failed", me, { offer: o.id }); return { ...out, error: "The email didn't send. Copy the message instead, or try again later." }; }
    }
    if (how !== "link") {
      await adminClient().from("quote_offers").update({ last_sent_at: new Date().toISOString(), send_count: o.send_count + 1 }).eq("id", o.id);
      await audit(b.id, "quote_resent", me, { offer: o.id, option: o.option_no, version: o.version, via: how });
    }
    revalidatePath(`/admin/bookings/${b.reference}`);
    return out;
  } catch (e) { return fail(e); }
}

/** Starts a new version of a sent quote, or copies it as another option. The original stays as it is until the new one is sent. */
export async function copyQuote(a: { id: string; as: "revision" | "option" }): Promise<QuoteResult> {
  try {
    const me = await requireOffice();
    const o = await own(a.id), sb = adminClient();
    const all = await loadOffers(o.booking_id);
    const revision = a.as === "revision";
    const draft = all.find((x) => x.option_no === o.option_no && x.status === "draft");
    if (revision && draft) return { id: draft.id };
    const option = revision ? o.option_no : Math.max(...all.map((x) => x.option_no)) + 1;
    if (option > 26) throw new Stop("This booking has too many quote options.");
    const version = revision ? Math.max(...all.filter((x) => x.option_no === option).map((x) => x.version)) + 1 : 1;
    const today = todayNZ(), i = inputSchema.parse(o.input);
    const input = { ...i, edited: null, schedule: i.schedule.date && i.schedule.date < today ? { ...i.schedule, date: "", dateTo: "" } : i.schedule };
    const { data, error } = await sb.from("quote_offers").insert({ ...columns(input), booking_id: o.booking_id, option_no: option, version, template_id: o.template_id, created_by: me.userId, created_by_name: me.name }).select("id").single();
    if (error) throw new Stop("Couldn't make the copy. Refresh the page and try again.");
    await audit(o.booking_id, revision ? "quote_revision_started" : "quote_drafted", me, { offer: data.id, option, version });
    return { id: data.id };
  } catch (e) { return fail(e); }
}

export async function cancelQuote(a: { id: string }): Promise<QuoteResult> {
  try {
    const me = await requireOffice();
    const o = await own(a.id);
    const { data } = await adminClient().from("quote_offers").update({ status: "cancelled" }).eq("id", o.id).in("status", ["draft", "sent", "viewed", "expired"]).select("id");
    if (!data?.length) throw new Stop("This quote has already been answered or closed.");
    await audit(o.booking_id, "quote_cancelled", me, { offer: o.id, option: o.option_no, version: o.version });
    const b = await loadBookingForQuote({ id: o.booking_id });
    revalidatePath(`/admin/bookings/${b?.reference}`);
    return { id: o.id };
  } catch (e) { return fail(e); }
}

/** For a customer who answers by phone, text or email. */
export async function recordAnswer(a: { id: string; accept: boolean; note: string }): Promise<QuoteResult> {
  try {
    const me = await requireOffice();
    const p = z.object({ accept: z.boolean(), note: z.string().trim().max(1000) }).parse(a);
    if (!p.note) throw new Stop("Say how the customer answered, for example \"phoned Tuesday\".");
    if (p.accept) await mustSend(me);
    const o = await own(a.id);
    const { data, error } = await adminClient().rpc("answer_quote_offer", { p_id: o.id, p_accept: p.accept, p_name: `${me.name} (office)`, p_note: p.note, p_terms: null, p_via: "office", p_actor: me.userId });
    if (error) throw error;
    if (data !== "ok") throw new Stop(ANSWERS[String(data)] ?? "This quote can't be answered now. Refresh the page.");
    const b = await loadBookingForQuote({ id: o.booking_id });
    revalidatePath(`/admin/bookings/${b?.reference}`);
    return { id: o.id };
  } catch (e) { return fail(e); }
}
const ANSWERS: Record<string, string> = {
  expired: "This quote has expired. Revise it to send a new version.", closed: "This quote has already been answered or closed.",
  booking_closed: "This booking is already held, confirmed or closed.", other_accepted: "Another option has already been accepted for this booking.",
};
