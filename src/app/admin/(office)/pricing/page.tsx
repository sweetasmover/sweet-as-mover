import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { mergePricing } from "@/lib/pricingConfig";
import { PricingForm } from "./PricingForm";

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
      <h1 className="mb-2 text-3xl font-black">Pricing and service rates</h1>
      <p className="mb-6 text-neutral-700">These are demo rates until you approve them for launch. Saving creates a new version; quotes already given don&apos;t change.</p>
      <Suspense fallback={<p>Loading…</p>}><Editor /></Suspense>
    </>
  );
}
