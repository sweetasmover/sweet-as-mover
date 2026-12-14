import { Suspense } from "react";
import { PageSkeleton } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { mergePricing } from "@/lib/pricingConfig";
import { PricingForm } from "./PricingForm";
import { PageHeader } from "@/components/admin/ui";

async function Editor() {
  const me = await requireOffice();
  const sb = await userClient();
  const { data } = await sb.from("price_settings").select("id, settings, note, created_at").order("id", { ascending: false }).limit(10);
  const latest = data?.[0];
  return (
    <>
      <PricingForm cfg={mergePricing(latest?.settings)} canEdit={["owner", "admin"].includes(me.role)} />
      <h2 className="mt-10 text-lg font-bold">History</h2>
      <ul className="text-sm">
        {data?.map((v) => (
          <li key={v.id}>Version {v.id}: {new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", dateStyle: "medium", timeStyle: "short" }).format(new Date(v.created_at))}{v.note ? `, ${v.note}` : ""}</li>
        ))}
      </ul>
    </>
  );
}

export default function PricingPage() {
  return (
    <>
      <PageHeader title="Pricing and rates" subtitle="Demo rates until you approve them for launch. Saving creates a new version; quotes already given don't change." />
      <Suspense fallback={<PageSkeleton />}><Editor /></Suspense>
    </>
  );
}
