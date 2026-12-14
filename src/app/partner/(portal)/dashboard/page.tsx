import type { Metadata } from "next";
import { connection } from "next/server";
import { requirePartner } from "@/lib/partners/auth";
import { loadPartnerOffers } from "@/lib/partners/queries";
import { DashboardView } from "@/components/partner/PartnerViews";
import { todayNZ } from "@/lib/dates";

export const metadata: Metadata = { title: "Dashboard" };

export default async function PartnerDashboard() {
  await connection();
  const [me, offers] = await Promise.all([requirePartner(), loadPartnerOffers()]);
  return <DashboardView ownerName={me.ownerName} status={me.status} message={me.message} offers={offers} today={todayNZ()} seenAt={me.jobsSeenAt} />;
}
