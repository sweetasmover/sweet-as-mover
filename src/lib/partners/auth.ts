import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { userClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/env";

export type PartnerSession = {
  userId: string; partnerId: string; businessName: string; ownerName: string; status: string;
  regions: string[]; message: string | null; jobsSeenAt: string | null;
};

/** The signed-in Moving Partner (any status), or a redirect to the partner login. Cached per request. */
export const requirePartner = cache(async (): Promise<PartnerSession> => {
  if (!hasSupabase()) redirect("/partner/login");
  const sb = await userClient();
  const { data } = await sb.auth.getClaims();
  const sub = data?.claims?.sub;
  if (!sub) redirect("/partner/login");
  let { data: p } = await sb.from("partners").select("id, business_name, owner_name, status, regions, message_to_partner, jobs_seen_at").eq("user_id", sub).maybeSingle();
  if (!p) {
    // First sign-in after confirming email: link the application with the same email.
    await sb.rpc("claim_partner_account");
    ({ data: p } = await sb.from("partners").select("id, business_name, owner_name, status, regions, message_to_partner, jobs_seen_at").eq("user_id", sub).maybeSingle());
  }
  if (!p) redirect("/partner/login?e=noapp");
  return { userId: sub, partnerId: p.id, businessName: p.business_name, ownerName: p.owner_name, status: p.status, regions: p.regions ?? [], message: p.message_to_partner, jobsSeenAt: p.jobs_seen_at };
});
