import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { PageSkeleton } from "@/components/admin/ui";
import { DispatchView, type AdminOffer, type AdminPayout } from "@/components/admin/DispatchView";
import { todayNZ } from "@/lib/dates";
import { emailAlertsReady } from "@/lib/partners/alerts";
import { assignOffer, cancelOffer, completeOffer, recordPayout } from "./actions";

export const metadata: Metadata = { title: "Dispatch", robots: { index: false } };

const OFFER_COLS = "id, reference, job_type, region, from_area, to_area, move_date, start_time, payout_cents, customer_price_cents, status, partner_id, offered_to, payout_id, partner:partners!job_offers_partner_id_fkey(business_name), offered:partners!job_offers_offered_to_fkey(business_name), bookings(reference)";

async function Dispatch({ searchParams }: { searchParams: Promise<{ tab?: string; n?: string }> }) {
  await connection();
  const [, sp] = await Promise.all([requireOffice(), searchParams]);
  const sb = await userClient();
  const [{ data: offers }, { data: partners }, { data: payouts }, { count: held }, { count: sent }] = await Promise.all([
    sb.from("job_offers").select(OFFER_COLS).order("move_date", { ascending: false }).limit(500),
    sb.from("partners").select("id, business_name").eq("status", "approved").order("business_name"),
    sb.from("partner_payouts").select("id, amount_cents, paid_on, reference, note, partners(business_name)").order("paid_on", { ascending: false }).limit(50),
    sb.from("partner_notifications").select("id", { count: "exact", head: true }).eq("status", "held"),
    sb.from("partner_notifications").select("id", { count: "exact", head: true }).eq("status", "sent"),
  ]);
  return (
    <DispatchView offers={(offers ?? []) as unknown as AdminOffer[]} partners={partners ?? []} payouts={(payouts ?? []) as unknown as AdminPayout[]}
      tab={sp.tab ?? "open"} notice={sp.n} today={todayNZ()} actions={{ assign: assignOffer, cancel: cancelOffer, complete: completeOffer, recordPayout }}
      alerts={{ held: held ?? 0, sent: sent ?? 0, emailOn: await emailAlertsReady() }} />
  );
}

export default function DispatchPage({ searchParams }: PageProps<"/admin/dispatch">) {
  return <Suspense fallback={<PageSkeleton />}><Dispatch searchParams={searchParams as Promise<{ tab?: string; n?: string }>} /></Suspense>;
}
