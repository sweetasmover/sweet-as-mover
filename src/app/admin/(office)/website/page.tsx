import { Suspense } from "react";
import { PageSkeleton } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { mergeSite } from "@/lib/siteConfig";
import { WebsiteForm } from "./WebsiteForm";
import { PageHeader, btn } from "@/components/admin/ui";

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
      <PageHeader title="Website settings" subtitle="Change your contact details and the main wording on the website. Saving updates the site straight away." actions={<a href="/" target="_blank" rel="noreferrer" className={btn.secondary}>View website</a>} />
      <Suspense fallback={<PageSkeleton />}><Editor /></Suspense>
    </>
  );
}
