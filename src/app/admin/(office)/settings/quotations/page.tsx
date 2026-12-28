import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { InstantForm } from "@/components/admin/quotes/SettingsForms";
import { PageHeader, PageSkeleton } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { loadFleet } from "@/lib/quotes/server";
import { getQuoteSettings } from "@/lib/quotes/settings";

export const metadata: Metadata = { title: "Quotation settings", robots: { index: false } };

async function Settings() {
  await connection(); // always the newest saved settings, never a copy made in advance
  const [me, fleet, { instant }] = await Promise.all([requireOffice(), loadFleet(), getQuoteSettings()]);
  const types = [...new Set([...fleet.map((v) => v.vehicle_type), ...instant.vehicleTypes])].sort();
  return <InstantForm value={instant} types={types} canEdit={["owner", "admin"].includes(me.role)} />;
}
export default function QuotationSettingsPage() {
  return <><PageHeader back={{ href: "/admin/more", label: "More" }} title="Quotation Settings" subtitle="Choose which website requests get an instant price. Everything else comes to you for a quote offer." /><Suspense fallback={<PageSkeleton />}><Settings /></Suspense></>;
}
