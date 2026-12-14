import "server-only";
import { cache } from "react";
import { userClient } from "@/lib/supabase/server";
import { OFFER_COLUMNS, type OfferPrivate, type PartnerOffer, type PartnerPayout } from "./summary";

/** Every offer this partner may see: open jobs (if approved) and their own jobs. RLS-filtered view. */
export const loadPartnerOffers = cache(async (): Promise<PartnerOffer[]> => {
  const sb = await userClient();
  const { data } = await sb.from("partner_job_offers").select(OFFER_COLUMNS).order("move_date").limit(300);
  return (data ?? []) as PartnerOffer[];
});

export async function loadPrivateDetails(ids: string[]): Promise<Record<string, OfferPrivate>> {
  if (!ids.length) return {};
  const sb = await userClient();
  const { data } = await sb.from("job_offer_private").select("offer_id, customer_name, customer_phone, pickup_address, dropoff_address, instructions").in("offer_id", ids);
  return Object.fromEntries((data ?? []).map((d) => [d.offer_id, d as OfferPrivate]));
}

export async function loadPayouts(partnerId: string): Promise<PartnerPayout[]> {
  const sb = await userClient();
  const { data } = await sb.from("partner_payouts").select("id, amount_cents, paid_on, reference, note").eq("partner_id", partnerId).order("paid_on", { ascending: false }).limit(100);
  return (data ?? []) as PartnerPayout[];
}
