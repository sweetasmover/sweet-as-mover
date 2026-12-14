import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, ExternalLink, Handshake } from "lucide-react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { Card, EmptyState, PageHeader, PageSkeleton, btn } from "@/components/admin/ui";
import { PartnerStatusBadge } from "@/components/admin/PartnerBits";
import { relativeDay } from "@/lib/admin/overview";
import { todayNZ } from "@/lib/dates";

export const metadata: Metadata = { title: "Moving Partners", robots: { index: false } };

const TABS = [
  { key: "new", label: "Applications", statuses: ["submitted", "under_review", "info_required"] },
  { key: "approved", label: "Approved", statuses: ["approved"] },
  { key: "other", label: "Suspended or declined", statuses: ["suspended", "declined"] },
];

type Row = { id: string; business_name: string; owner_name: string; mobile: string; email: string; regions: string[]; status: string; created_at: string; partner_vehicles: { id: string }[] };

async function List({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [, sp] = await Promise.all([requireOffice(), searchParams]);
  const sb = await userClient();
  const { data } = await sb.from("partners").select("id, business_name, owner_name, mobile, email, regions, status, created_at, partner_vehicles(id)").order("created_at", { ascending: false });
  const all = (data ?? []) as Row[];
  const tab = TABS.find((t) => t.key === sp.tab) ?? TABS[0];
  const rows = all.filter((p) => tab.statuses.includes(p.status));
  const today = todayNZ();
  return (
    <>
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 text-sm">
        {TABS.map((t) => {
          const n = all.filter((p) => t.statuses.includes(p.status)).length;
          return (
            <Link key={t.key} href={`/admin/partners?tab=${t.key}`} aria-current={t.key === tab.key ? "page" : undefined}
              className={`whitespace-nowrap rounded-md px-3 py-1.5 font-medium ${t.key === tab.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}>
              {t.label} <span className="ml-1 text-xs text-slate-500">{n}</span>
            </Link>
          );
        })}
      </div>
      <Card pad={false}>
        {rows.length ? (
          <ul className="divide-y divide-slate-100">
            {rows.map((p) => (
              <li key={p.id}>
                <Link href={`/admin/partners/${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">{p.business_name}<PartnerStatusBadge status={p.status} /></p>
                    <p className="truncate text-sm text-slate-500">{p.owner_name} · {p.mobile} · {p.regions.join(", ") || "No areas"} · {p.partner_vehicles.length} vehicle{p.partner_vehicles.length === 1 ? "" : "s"}</p>
                  </div>
                  <span className="hidden text-xs text-slate-500 sm:block">Applied {relativeDay(p.created_at.slice(0, 10), today)}</span>
                  <ChevronRight aria-hidden className="h-4 w-4 text-slate-300" />
                </Link>
              </li>
            ))}
          </ul>
        ) : <EmptyState icon={Handshake} title={tab.key === "new" ? "No applications waiting" : "Nobody here yet"}>Share the Become a Moving Partner page to recruit owner-drivers.</EmptyState>}
      </Card>
    </>
  );
}

export default function PartnersPage({ searchParams }: PageProps<"/admin/partners">) {
  return (
    <>
      <PageHeader title="Moving Partners" subtitle="Subcontractor applications, approvals and details."
        actions={<a href="/become-a-partner" target="_blank" rel="noreferrer" className={btn.secondary}><ExternalLink aria-hidden className="h-4 w-4" />Public partner page</a>} />
      <Suspense fallback={<PageSkeleton />}><List searchParams={searchParams as Promise<{ tab?: string }>} /></Suspense>
    </>
  );
}
