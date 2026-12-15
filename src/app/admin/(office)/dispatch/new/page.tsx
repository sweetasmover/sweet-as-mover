import type { Metadata } from "next";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { PageHeader, PageSkeleton, shortAddress } from "@/components/admin/ui";
import { firstStop, lastStop, latestQuote } from "@/lib/admin/overview";
import { createOffer } from "../actions";
import { NewOfferForm, type OfferPrefill } from "./NewOfferForm";

export const metadata: Metadata = { title: "New job offer", robots: { index: false } };

type B = {
  reference: string; move_date: string | null; start_time: string | null; volume_m3: number | null; notes: string | null; details: Record<string, unknown>;
  customers: { full_name: string; phone: string | null } | null;
  booking_stops: { position: number; kind: string; address: string; property_type: string | null; stairs: string | null; parking: string | null; flags: string[] | null }[];
  quote_versions: { version: number; total_cents: number | null; kind: string }[];
};

async function Form({ searchParams }: { searchParams: Promise<{ booking?: string }> }) {
  const [, sp] = await Promise.all([requireOffice(), searchParams]);
  const sb = await userClient();
  const [{ data: partners }, { data: b }] = await Promise.all([
    sb.from("partners").select("id, business_name").eq("status", "approved").order("business_name"),
    sp.booking
      ? sb.from("bookings").select("reference, move_date, start_time, volume_m3, notes, details, customers(full_name, phone), booking_stops(position, kind, address, property_type, stairs, parking, flags), quote_versions(version, total_cents, kind)").eq("reference", sp.booking).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  let prefill: OfferPrefill = {};
  const booking = b as unknown as B | null;
  if (booking) {
    type Stop = B["booking_stops"][number];
    const from = firstStop(booking) as Stop | undefined, to = lastStop(booking) as Stop | undefined;
    const q = latestQuote(booking);
    const det = (booking.details ?? {}) as { movers?: number; helpers?: number; hours?: number; hoursEstimate?: number };
    const crew = Number(det.movers ?? det.helpers ?? 2);
    const hours = det.hours ?? det.hoursEstimate;
    prefill = {
      booking_reference: booking.reference, move_date: booking.move_date ?? undefined, start_time: booking.start_time ?? undefined,
      from_area: shortAddress(from?.address), to_area: to && to !== from ? shortAddress(to.address) : undefined,
      volume_m3: booking.volume_m3 != null ? String(booking.volume_m3) : undefined, movers_required: String(Number.isFinite(crew) && crew > 0 ? crew : 2),
      est_hours: hours != null && Number.isFinite(Number(hours)) ? String(hours) : undefined,
      property: from?.property_type ?? undefined,
      access_notes: [from?.stairs && `Pick-up stairs: ${from.stairs}`, from?.parking && `Parking: ${from.parking}`, from?.flags?.filter((f) => f !== "stairs").length && `Pick-up restrictions: ${from.flags.filter((f) => f !== "stairs").join(", ")}`].filter(Boolean).join(". ") || undefined,
      customer_price: q?.total_cents != null ? (q.total_cents / 100).toFixed(2) : undefined,
      customer_name: booking.customers?.full_name, customer_phone: booking.customers?.phone ?? undefined,
      pickup_address: from?.address, dropoff_address: to && to !== from ? to.address : undefined, instructions: booking.notes ?? undefined,
    };
  }
  return (
    <>
      <PageHeader back={{ href: "/admin/dispatch", label: "Dispatch" }} title="New job offer"
        subtitle={booking ? <>From booking <span className="font-mono">{booking.reference}</span>. Check the details before posting.</> : "Post a job for Moving Partners to accept."} />
      <NewOfferForm prefill={prefill} partners={partners ?? []} action={createOffer} />
    </>
  );
}

export default function NewOfferPage({ searchParams }: PageProps<"/admin/dispatch/new">) {
  return <Suspense fallback={<PageSkeleton />}><Form searchParams={searchParams as Promise<{ booking?: string }>} /></Suspense>;
}
