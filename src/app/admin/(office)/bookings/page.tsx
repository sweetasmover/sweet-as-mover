import type { Metadata } from "next";
import { PageSkeleton } from "@/components/admin/ui";
import { Suspense } from "react";
import { connection } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import { todayNZ } from "@/lib/dates";
import { loadBookings, loadQuoteStatuses } from "@/lib/admin/queries";
import { TABS, inTab, matches } from "@/lib/admin/bookingTabs";
import { BookingsView } from "@/components/admin/BookingsView";

export const metadata: Metadata = { title: "Bookings", robots: { index: false } };
type SP = { tab?: string; q?: string; service?: string };

async function List({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  const today = todayNZ();
  const [, sp, allRows, quotes] = await Promise.all([requireOffice(), searchParams, loadBookings(), loadQuoteStatuses(today)]);
  const tab = TABS.some((t) => t.key === sp.tab) ? sp.tab! : "all";
  const q = (sp.q ?? "").slice(0, 100);
  const service = ["fixed", "hourly", "helpers"].includes(sp.service ?? "") ? sp.service! : "";
  const all = allRows.filter((b) => (!service || b.service === service) && matches(b, q));
  const counts = Object.fromEntries(TABS.map((t) => [t.key, all.filter((b) => inTab(b, t.key, today)).length]));
  const rows = all.filter((b) => inTab(b, tab, today));
  if (tab === "upcoming") rows.sort((a, b) => (a.move_date ?? "9").localeCompare(b.move_date ?? "9"));
  return <BookingsView rows={rows} counts={counts} tab={tab} q={q} service={service} today={today} quotes={quotes} />;
}

export default function BookingsPage({ searchParams }: PageProps<"/admin/bookings">) {
  return <Suspense fallback={<PageSkeleton />}><List searchParams={searchParams as Promise<SP>} /></Suspense>;
}
