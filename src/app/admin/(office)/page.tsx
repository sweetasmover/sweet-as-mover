import type { Metadata } from "next";
import Link from "next/link";
import { BellRing } from "lucide-react";
import { PageSkeleton } from "@/components/admin/ui";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import { todayNZ } from "@/lib/dates";
import { buildOverview } from "@/lib/admin/overview";
import { countReminders, loadBookings, loadJobReservations } from "@/lib/admin/queries";
import { OverviewView } from "@/components/admin/OverviewView";

export const metadata: Metadata = { title: "Overview", robots: { index: false } };

async function Overview() {
  await connection(); // render per request (uses today's date)
  const today = todayNZ();
  // Sign-in check and data load run side by side (the data is protected by row level security anyway).
  const [me, bookings, res, reminders] = await Promise.all([requireOffice(), loadBookings(), loadJobReservations(today, 8), countReminders()]);
  return (<>
    {reminders > 0 && <Link href="/admin/reminders" className="mb-5 flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm font-semibold text-orange-900 hover:bg-orange-100">
      <BellRing aria-hidden className="h-5 w-5 shrink-0" /><span className="flex-1">{reminders} payment reminder{reminders === 1 ? "" : "s"} waiting for your OK</span><span aria-hidden>→</span></Link>}
    <OverviewView ov={buildOverview(bookings, res, today)} today={today} name={me.name} />
  </>);
}

export default function OverviewPage() {
  return <Suspense fallback={<PageSkeleton />}><Overview /></Suspense>;
}
