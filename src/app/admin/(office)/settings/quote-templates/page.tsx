import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { ChevronRight, FileText, Plus } from "lucide-react";
import { GeneralForm } from "@/components/admin/quotes/SettingsForms";
import { Card, PageHeader, PageSkeleton, btn } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { KINDS, kindLabel } from "@/lib/quotes/catalogue";
import { loadTemplates } from "@/lib/quotes/server";
import { getQuoteSettings } from "@/lib/quotes/settings";

export const metadata: Metadata = { title: "Quotation templates", robots: { index: false } };

async function Templates() {
  await connection(); // always the newest saved settings, never a copy made in advance
  const [me, all, { general }] = await Promise.all([requireOffice(), loadTemplates(true), getQuoteSettings()]);
  const order = KINDS.map((k) => k.id as string);
  const rows = [...all].sort((a, b) => Number(b.active) - Number(a.active) || order.indexOf(a.kind) - order.indexOf(b.kind) || Number(b.is_default) - Number(a.is_default));
  return (
    <div className="space-y-6">
      <Card title="Templates" icon={FileText} pad={false}><ul className="divide-y divide-slate-100">
        {rows.map((t) => <li key={t.id}><Link href={`/admin/settings/quote-templates/${t.id}`} className={`flex items-center gap-3 px-4 py-3 hover:bg-slate-50 ${t.active ? "" : "opacity-60"}`}>
          <span className="min-w-0 flex-1"><span className="block font-semibold text-slate-900">{t.name}</span><span className="block text-xs text-slate-600">{kindLabel(t.kind)}, {t.content.pricingMode === "hourly" ? "hourly rate" : "fixed price"}</span></span>
          {t.is_default && <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-xs font-medium text-brand-blue">Default</span>}{!t.active && <span className="text-xs">Archived</span>}<ChevronRight aria-hidden className="h-4 w-4 text-slate-300" /></Link></li>)}
        {rows.length === 0 && <li className="p-4 text-sm text-slate-600">No templates yet.</li>}
      </ul></Card>
      <GeneralForm value={general} canEdit={["owner", "admin"].includes(me.role)} />
    </div>
  );
}
export default function QuoteTemplatesPage() {
  return <><PageHeader back={{ href: "/admin/more", label: "More" }} title="Quotation Templates" subtitle="Wording and defaults for new quotes. Quotes already sent or accepted never change." actions={<Link href="/admin/settings/quote-templates/new" className={btn.primary}><Plus aria-hidden className="h-4 w-4" />New template</Link>} /><Suspense fallback={<PageSkeleton />}><Templates /></Suspense></>;
}
