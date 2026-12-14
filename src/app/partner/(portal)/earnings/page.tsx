import type { Metadata } from "next";
import { connection } from "next/server";
import { requirePartner } from "@/lib/partners/auth";
import { loadPartnerOffers, loadPayouts } from "@/lib/partners/queries";
import { EarningsView } from "@/components/partner/PartnerViews";
import { todayNZ } from "@/lib/dates";

export const metadata: Metadata = { title: "Earnings" };

export default async function PartnerEarnings() {
  await connection();
  const me = await requirePartner();
  const [offers, payouts] = await Promise.all([loadPartnerOffers(), loadPayouts(me.partnerId)]);
  return <EarningsView offers={offers} payouts={payouts} today={todayNZ()} />;
}
