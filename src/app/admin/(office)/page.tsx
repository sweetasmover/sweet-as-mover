import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { todayNZ } from "@/lib/dates";
import { buildOverview } from "@/lib/admin/overview";
import { loadBookings, loadJobReservations } from "@/lib/admin/queries";
import { OverviewView } from "@/components/admin/OverviewView";

export const metadata: Metadata = { title: "Overview", robots: { index: false } };

async function Overview() {
  const me = await requireOffice();
  const today = todayNZ();
  const [bookings, res] = await Promise.all([loadBookings(), loadJobReservations(today, 8)]);
  return <OverviewView ov={buildOverview(bookings, res, today)} today={today} name={me.name} />;
}

export default function OverviewPage() {
  return <Suspense fallback={<p className="text-slate-500">Loading…</p>}><Overview /></Suspense>;
}
