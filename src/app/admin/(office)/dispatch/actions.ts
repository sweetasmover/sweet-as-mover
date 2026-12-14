"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { dollarsToCents, newOfferReference } from "@/lib/partners/dispatch";
import { REGIONS } from "@/lib/partners/constants";
import { queueJobAlerts } from "@/lib/partners/alerts";

const opt = (max: number) => z.string().trim().max(max).transform((s) => s || null);
const optNum = (max: number) => z.string().trim().transform((s) => (s === "" ? null : Number(s))).refine((n) => n === null || (Number.isFinite(n) && n >= 0 && n <= max));

export type OfferState = { error?: string };

export async function createOffer(_: OfferState, f: FormData): Promise<OfferState> {
  const me = await requireOffice();
  const parsed = z.object({
    booking_reference: opt(40),
    job_type: z.enum(["fixed", "labour", "backload", "single_item"]),
    region: z.enum(REGIONS as [string, ...string[]]),
    from_area: z.string().trim().min(1).max(80),
    to_area: opt(80),
    move_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    start_time: opt(20),
    est_hours: optNum(48),
    movers_required: z.coerce.number().int().min(1).max(20),
    volume_m3: optNum(500),
    property: opt(120), access_notes: opt(500), equipment: opt(300),
    payout: z.string(), customer_price: z.string(),
    offered_to: z.string().uuid().or(z.literal("")).transform((s) => s || null),
    customer_name: opt(120), customer_phone: opt(40), pickup_address: opt(300), dropoff_address: opt(300), instructions: opt(1000),
  }).safeParse(Object.fromEntries(f));
  if (!parsed.success) return { error: "Please check the highlighted details: area, date, movers and numbers." };
  const d = parsed.data;
  const payout_cents = dollarsToCents(d.payout);
  if (!payout_cents) return { error: "Enter the partner payout, e.g. 420." };
  const customer_price_cents = d.customer_price.trim() ? dollarsToCents(d.customer_price) : null;
  if (d.customer_price.trim() && customer_price_cents == null) return { error: "The customer price isn't a valid amount." };

  const sb = await userClient();
  let booking_id: string | null = null;
  if (d.booking_reference) {
    const { data: b } = await sb.from("bookings").select("id").eq("reference", d.booking_reference).maybeSingle();
    booking_id = b?.id ?? null;
  }
  const row = {
    booking_id, job_type: d.job_type, region: d.region, from_area: d.from_area, to_area: d.to_area, move_date: d.move_date,
    start_time: d.start_time, est_hours: d.est_hours, movers_required: d.movers_required, volume_m3: d.volume_m3, property: d.property,
    access_notes: d.access_notes, equipment: d.equipment, payout_cents, customer_price_cents, offered_to: d.offered_to, created_by: me.userId,
  };
  let id: string | undefined;
  for (let attempt = 0; attempt < 3 && !id; attempt++) {
    const { data, error } = await sb.from("job_offers").insert({ ...row, reference: newOfferReference() }).select("id").single();
    if (data) id = data.id;
    else if (error?.code !== "23505") return { error: "Couldn't create the job offer. Please try again." };
  }
  if (!id) return { error: "Couldn't create the job offer. Please try again." };
  const priv = { customer_name: d.customer_name, customer_phone: d.customer_phone, pickup_address: d.pickup_address, dropoff_address: d.dropoff_address, instructions: d.instructions };
  if (Object.values(priv).some(Boolean)) await sb.from("job_offer_private").insert({ offer_id: id, ...priv });
  await sb.from("job_offer_events").insert({ offer_id: id, actor: me.userId, event: d.offered_to ? "offered_direct" : "posted" });
  const { data: posted } = await sb.from("job_offers").select("reference, region, from_area, to_area, move_date, start_time, payout_cents, offered_to").eq("id", id).single();
  if (posted) await queueJobAlerts(sb, id, posted);
  revalidatePath("/admin/dispatch");
  redirect("/admin/dispatch?tab=open&n=created");
}

const idOf = (f: FormData) => z.string().uuid().parse(f.get("id"));

export async function assignOffer(f: FormData) {
  const me = await requireOffice();
  const id = idOf(f);
  const partner = z.string().uuid().parse(f.get("partner"));
  const sb = await userClient();
  const { data } = await sb.from("job_offers").update({ status: "assigned", partner_id: partner, assigned_at: new Date().toISOString() })
    .eq("id", id).eq("status", "open").select("id");
  if (data?.length) await sb.from("job_offer_events").insert({ offer_id: id, actor: me.userId, event: "assigned_by_office", data: { partner } });
  revalidatePath("/admin/dispatch");
  redirect(`/admin/dispatch?tab=assigned&n=${data?.length ? "assigned" : "notopen"}`);
}

export async function cancelOffer(f: FormData) {
  const me = await requireOffice();
  const id = idOf(f);
  const sb = await userClient();
  const { data } = await sb.from("job_offers").update({ status: "cancelled" }).eq("id", id).in("status", ["open", "assigned"]).select("id");
  if (data?.length) {
    await sb.from("job_offer_events").insert({ offer_id: id, actor: me.userId, event: "cancelled" });
    await sb.from("partner_notifications").update({ status: "skipped", error: "job cancelled" }).eq("offer_id", id).eq("status", "held");
  }
  revalidatePath("/admin/dispatch");
}

export async function completeOffer(f: FormData) {
  const me = await requireOffice();
  const id = idOf(f);
  const sb = await userClient();
  const { data } = await sb.from("job_offers").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", id).in("status", ["assigned", "in_progress"]).select("id");
  if (data?.length) await sb.from("job_offer_events").insert({ offer_id: id, actor: me.userId, event: "completed_by_office" });
  revalidatePath("/admin/dispatch");
}

/** Records one bank payment to a partner covering all their completed, unpaid jobs. No money is moved by the website. */
export async function recordPayout(f: FormData) {
  const me = await requireOffice();
  const d = z.object({
    partner: z.string().uuid(),
    paid_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    reference: z.string().trim().max(60),
    jobs: z.string().transform((s) => s.split(",").filter(Boolean)).pipe(z.array(z.string().uuid()).min(1).max(500)),
  }).parse(Object.fromEntries(f));
  const sb = await userClient();
  const { data: jobs } = await sb.from("job_offers").select("id, payout_cents")
    .in("id", d.jobs).eq("partner_id", d.partner).eq("status", "completed").is("payout_id", null);
  if (!jobs?.length) redirect("/admin/dispatch?tab=payouts&n=nothing");
  const amount = jobs.reduce((t, j) => t + j.payout_cents, 0);
  const { data: payout, error } = await sb.from("partner_payouts")
    .insert({ partner_id: d.partner, amount_cents: amount, paid_on: d.paid_on, reference: d.reference || null, note: `${jobs.length} job${jobs.length === 1 ? "" : "s"}`, created_by: me.userId })
    .select("id").single();
  if (error || !payout) redirect("/admin/dispatch?tab=payouts&n=error");
  const { data: linked } = await sb.from("job_offers").update({ payout_id: payout.id }).in("id", jobs.map((j) => j.id)).is("payout_id", null).select("id, payout_cents");
  // If something changed in between, make the payment match exactly the jobs it covers.
  const linkedAmount = (linked ?? []).reduce((t, j) => t + j.payout_cents, 0);
  if (linkedAmount !== amount) {
    if (!linked?.length) await sb.from("partner_payouts").delete().eq("id", payout.id);
    else await sb.from("partner_payouts").update({ amount_cents: linkedAmount, note: `${linked.length} job${linked.length === 1 ? "" : "s"}` }).eq("id", payout.id);
  }
  revalidatePath("/admin/dispatch");
  redirect("/admin/dispatch?tab=payouts&n=paid");
}
