import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { TemplateEditor } from "@/components/admin/quotes/TemplateEditor";
import { PageHeader, PageSkeleton } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { DEFAULT_TEMPLATES } from "@/lib/quotes/defaults";
import { loadTemplates } from "@/lib/quotes/server";
import { getQuoteSettings } from "@/lib/quotes/settings";

export const metadata: Metadata = { title: "Quotation template", robots: { index: false } };

async function Editor({ params }: { params: Promise<{ id: string }> }) {
  await connection(); // always the newest saved settings, never a copy made in advance
  const [me, { id }, all, { general }] = await Promise.all([requireOffice(), params, loadTemplates(true), getQuoteSettings()]);
  const t = all.find((x) => x.id === id);
  if (!t && id !== "new") notFound();
  const start = t ? { id: t.id, updatedAt: t.updated_at ?? null, isDefault: t.is_default, active: t.active, content: t.content }
    : { id: null, updatedAt: null, isDefault: false, active: true, content: { ...DEFAULT_TEMPLATES.find((x) => x.kind === "custom")!, name: "" } };
  return <><PageHeader back={{ href: "/admin/settings/quote-templates", label: "Quotation Templates" }} title={t?.name ?? "New template"} />
    <TemplateEditor key={id} t={start} general={general} staffName={me.name} canEdit={["owner", "admin"].includes(me.role)} /></>;
}
export default function TemplatePage({ params }: PageProps<"/admin/settings/quote-templates/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><Editor params={params} /></Suspense>;
}
