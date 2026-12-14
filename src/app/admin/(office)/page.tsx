import type { Metadata } from "next";
import { PageSkeleton } from "@/components/admin/ui";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import { todayNZ } from "@/lib/dates";
import { buildOverview } from "@/lib/admin/overview";
import { loadBookings, loadJobReservations } from "@/lib/admin/queries";
import { OverviewView } from "@/components/admin/OverviewView";

export const metadata: Metadata = { title: "Overview", robots: { index: false } };

async function Overview() {
  await connection(); // render per request (uses today's date)
  const today = todayNZ();
  // Sign-in check and data load run side by side (the data is protected by row level security anyway).
  const [me, bookings, res] = await Promise.all([requireOffice(), loadBookings(), loadJobReservations(today, 8)]);
  return <OverviewView ov={buildOverview(bookings, res, today)} today={today} name={me.name} />;
}

export default function OverviewPage() {
  return <Suspense fallback={<PageSkeleton />}><Overview /></Suspense>;
}
