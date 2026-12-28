import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { BuilderPage } from "@/components/admin/quotes/BuilderPage";
import { PageHeader, PageSkeleton } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { loadBookingForQuote } from "@/lib/quotes/server";

export const metadata: Metadata = { title: "Create quote", robots: { index: false } };

async function NewQuote({ params }: { params: Promise<{ ref: string }> }) {
  await connection();
  const [me, { ref }] = await Promise.all([requireOffice(), params]);
  const b = await loadBookingForQuote({ reference: decodeURIComponent(ref) });
  if (!b) notFound();
  return <><PageHeader back={{ href: `/admin/bookings/${b.reference}`, label: b.reference }} title="Create Quote Offer" subtitle={`For ${b.customer.full_name}. Check the details, then preview and send.`} /><BuilderPage booking={b} me={me} /></>;
}
export default function NewQuotePage({ params }: PageProps<"/admin/bookings/[ref]/quote/new">) {
  return <Suspense fallback={<PageSkeleton />}><NewQuote params={params} /></Suspense>;
}
