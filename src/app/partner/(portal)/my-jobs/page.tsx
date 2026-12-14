import type { Metadata } from "next";
import { connection } from "next/server";
import { requirePartner } from "@/lib/partners/auth";
import { loadPartnerOffers, loadPrivateDetails } from "@/lib/partners/queries";
import { MyJobsView } from "@/components/partner/PartnerViews";
import { todayNZ } from "@/lib/dates";
import { updateJob } from "../actions";

export const metadata: Metadata = { title: "My jobs" };

export default async function PartnerMyJobs({ searchParams }: PageProps<"/partner/my-jobs">) {
  await connection();
  const [, offers, sp] = await Promise.all([requirePartner(), loadPartnerOffers(), searchParams]);
  const active = offers.filter((o) => o.is_mine && (o.status === "assigned" || o.status === "in_progress")).map((o) => o.id);
  const privates = await loadPrivateDetails(active);
  return <MyJobsView offers={offers} privates={privates} today={todayNZ()} update={updateJob} notice={typeof sp.n === "string" ? sp.n : undefined} />;
}
