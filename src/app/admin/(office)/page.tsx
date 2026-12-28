import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, FileCheck } from "lucide-react";
import { PageSkeleton } from "@/components/admin/ui";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import { todayNZ } from "@/lib/dates";
import { buildOverview } from "@/lib/admin/overview";
import { countReminders, loadBookings, loadJobReservations, loadQuoteStatuses } from "@/lib/admin/queries";
import { OverviewView } from "@/components/admin/OverviewView";

export const metadata: Metadata = { title: "Overview", robots: { index: false } };

async function Overview() {
  await connection(); // render per request (uses today's date)
  const today = todayNZ();
  // Sign-in check and data load run side by side (the data is protected by row level security anyway).
  const [me, bookings, res, reminders, quotes] = await Promise.all([requireOffice(), loadBookings(), loadJobReservations(today, 8), countReminders(), loadQuoteStatuses(today)]);
  const answered = bookings.filter((b) => ["quoted", "expired"].includes(b.status) && ["accepted", "declined"].includes(quotes[b.id])).sort((a, b) => quotes[a.id].localeCompare(quotes[b.id]));
  return (<>
    {reminders > 0 && <Link href="/admin/reminders" className="mb-5 flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-900 hover:bg-orange-100">
      <BellRing aria-hidden className="h-5 w-5 shrink-0" /><span className="flex-1">{reminders} payment reminder{reminders === 1 ? "" : "s"} waiting for your OK</span><span aria-hidden>→</span></Link>}
    {answered.length > 0 && <ul className="mb-5 divide-y divide-emerald-100 overflow-hidden rounded-xl border border-emerald-200 bg-emerald-50 text-sm">{answered.slice(0, 5).map((b) => { const yes = quotes[b.id] === "accepted"; return (
      <li key={b.id}><Link href={`/admin/bookings/${b.reference}${yes ? "#confirm" : ""}`} className="flex items-center gap-3 px-4 py-3 font-semibold text-emerald-900 hover:bg-emerald-100"><FileCheck aria-hidden className="h-5 w-5 shrink-0" /><span className="flex-1">{b.customers?.full_name} {yes ? "accepted your quote. Confirm it or send the deposit invoice." : "declined your quote. See if you can help."}</span><span aria-hidden>→</span></Link></li>); })}</ul>}
    <OverviewView ov={buildOverview(bookings, res, today)} today={today} name={me.name} />
  </>);
}

export default function OverviewPage() {
  return <Suspense fallback={<PageSkeleton />}><Overview /></Suspense>;
}
