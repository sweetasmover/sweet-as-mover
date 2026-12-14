import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { mergeSite } from "@/lib/siteConfig";
import { WebsiteForm } from "./WebsiteForm";

const when = new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", dateStyle: "medium", timeStyle: "short" });

async function Editor() {
  const me = await requireOffice();
  const sb = await userClient();
  const { data } = await sb.from("site_settings").select("id, settings, note, created_at").order("id", { ascending: false }).limit(10);
  return (
    <>
      <WebsiteForm cfg={mergeSite(data?.[0]?.settings)} canEdit={["owner", "admin"].includes(me.role)} />
      {!!data?.length && (
        <>
          <h2 className="mt-10 text-lg font-bold">History</h2>
          <ul className="text-sm">
            {data.map((v) => <li key={v.id}>Version {v.id}: {when.format(new Date(v.created_at))}{v.note ? `, ${v.note}` : ""}</li>)}
          </ul>
        </>
      )}
    </>
  );
}

export default function WebsitePage() {
  return (
    <>
      <h1 className="mb-2 text-3xl font-black">Website settings</h1>
      <p className="mb-6 text-neutral-700">Change your contact details and the main wording on the website. Saving updates the site straight away. Prices are under Pricing.</p>
      <Suspense fallback={<p>Loading…</p>}><Editor /></Suspense>
    </>
  );
}
