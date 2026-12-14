import type { Metadata } from "next";
import { connection } from "next/server";
import { requirePartner } from "@/lib/partners/auth";
import { userClient } from "@/lib/supabase/server";
import { loadPartnerOffers } from "@/lib/partners/queries";
import { JobsView } from "@/components/partner/PartnerViews";
import { todayNZ } from "@/lib/dates";
import { acceptJob } from "../actions";

export const metadata: Metadata = { title: "Find jobs" };

export default async function PartnerJobs({ searchParams }: PageProps<"/partner/jobs">) {
  await connection();
  const [me, offers, sp] = await Promise.all([requirePartner(), loadPartnerOffers(), searchParams]);
  // Remember this visit so the "New" badges and alerts count only later jobs.
  if (me.status === "approved") await (await userClient()).rpc("mark_jobs_seen");
  return <JobsView seenAt={me.jobsSeenAt} offers={offers} approved={me.status === "approved"} status={me.status} message={me.message} today={todayNZ()} accept={acceptJob} notice={typeof sp.n === "string" ? sp.n : undefined} />;
}
