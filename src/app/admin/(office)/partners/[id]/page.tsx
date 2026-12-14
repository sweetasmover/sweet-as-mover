import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Building2, ClipboardCheck, ExternalLink, FileText, Lock, Truck, Wallet } from "lucide-react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { Card, PageHeader, PageSkeleton, btn, field } from "@/components/admin/ui";
import { PartnerStatusBadge } from "@/components/admin/PartnerBits";
import { ALL_PARTNER_STATUSES, DOC_TYPES, docStatusLabels, docStatusTone, partnerStatusLabels } from "@/lib/partners/constants";
import { formatNZDate } from "@/lib/dates";
import { formatNZD } from "@/lib/settings";
import { reviewDocument, updatePartner } from "../actions";

export const metadata: Metadata = { title: "Partner", robots: { index: false } };

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  const [, { id }] = await Promise.all([requireOffice(), params]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const sb = await userClient();
  const [{ data: p }, { data: vehicles }, { data: jobs }, { data: docs }] = await Promise.all([
    sb.from("partners").select("*").eq("id", id).maybeSingle(),
    sb.from("partner_vehicles").select("*").eq("partner_id", id).order("created_at"),
    sb.from("job_offers").select("status, payout_cents, payout_id").eq("partner_id", id),
    sb.from("partner_documents").select("id, doc_type, file_path, file_name, expires_on, status, review_note, created_at").eq("partner_id", id).order("created_at", { ascending: false }),
  ]);
  // Short-lived private links so documents can be opened without making them public.
  const links: Record<string, string> = {};
  if (docs?.length) {
    const { data: signed } = await sb.storage.from("partner-docs").createSignedUrls(docs.map((d) => d.file_path), 600);
    for (const s of signed ?? []) if (s.path && s.signedUrl) links[s.path] = s.signedUrl;
  }
  const today = new Date().toISOString().slice(0, 10);
  if (!p) notFound();
  const done = (jobs ?? []).filter((j) => j.status === "completed");
  const unpaid = done.filter((j) => !j.payout_id).reduce((t, j) => t + j.payout_cents, 0);
  const row = (k: string, v: React.ReactNode) => <div className="flex justify-between gap-4 py-2"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium text-slate-900">{v || "–"}</dd></div>;
  return (
    <>
      <PageHeader back={{ href: "/admin/partners", label: "Moving Partners" }} title={p.business_name}
        subtitle={<span className="flex flex-wrap items-center gap-2"><PartnerStatusBadge status={p.status} />Applied {new Date(p.created_at).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland" })}{p.user_id ? " · has a login" : " · no login yet"}</span>} />
      <div className="grid gap-6 lg:grid-cols-3 [&>*]:min-w-0">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Business" icon={Building2}>
            <dl className="divide-y divide-slate-100 text-sm">
              {row("Trading name", p.trading_name)}{row("Owner", p.owner_name)}
              {row("Mobile", p.mobile && <a className="text-brand-blue underline" href={`tel:${p.mobile.replace(/\s/g, "")}`}>{p.mobile}</a>)}
              {row("Email", <a className="text-brand-blue underline" href={`mailto:${p.email}`}>{p.email}</a>)}
              {row("Address", p.address)}{row("NZBN", p.nzbn)}{row("GST registered", p.gst_registered ? "Yes" : "No")}
              {row("Experience", p.years_experience != null ? `${p.years_experience} years` : null)}{row("Movers available", p.movers_available)}
              {row("Areas", p.regions?.join(", "))}{row("Services", p.services?.join(", "))}{row("Equipment", p.equipment)}
            </dl>
          </Card>
          <Card title="Documents" icon={FileText} actions={<span className="flex items-center gap-1 text-xs text-slate-500"><Lock aria-hidden className="h-3.5 w-3.5" />Private</span>}>
            {docs?.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {docs.map((d) => (
                  <li key={d.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold">{DOC_TYPES[d.doc_type] ?? d.doc_type} <span className={`ml-1 rounded-md px-1.5 py-0.5 text-xs font-semibold ${docStatusTone[d.status]}`}>{docStatusLabels[d.status]}</span></p>
                        <p className="truncate text-slate-500">{d.file_name}{d.expires_on ? <> · <span className={d.expires_on < today ? "font-semibold text-red-700" : ""}>{d.expires_on < today ? "expired" : "expires"} {formatNZDate(d.expires_on)}</span></> : ""}</p>
                      </div>
                      {links[d.file_path] && <a href={links[d.file_path]} target="_blank" rel="noreferrer" className={btn.secondary}><ExternalLink aria-hidden className="h-4 w-4" />Open</a>}
                    </div>
                    <form action={reviewDocument} className="mt-2 flex flex-wrap items-center gap-2">
                      <input type="hidden" name="id" value={d.id} /><input type="hidden" name="partner" value={p.id} />
                      <input name="review_note" defaultValue={d.review_note ?? ""} maxLength={500} placeholder="Note to partner (optional)" className={`${field} min-w-40 flex-1`} />
                      <button name="status" value="accepted" className={btn.secondary}>Accept</button>
                      <button name="status" value="rejected" className={btn.danger}>Ask for a new one</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-slate-500">No documents uploaded yet. Partners upload them from their portal (Account, then Documents).</p>}
          </Card>
          <Card title="Vehicles" icon={Truck} actions={<span className="flex items-center gap-1 text-xs text-slate-500"><Lock aria-hidden className="h-3.5 w-3.5" />Capacity is office-only</span>}>
            {vehicles?.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {vehicles.map((v) => (
                  <li key={v.id} className="py-2">
                    <p className="font-semibold">{v.vehicle_type}{v.make_model ? ` · ${v.make_model}` : ""}{v.registration ? ` · ${v.registration}` : ""}</p>
                    <p className="text-slate-600">{[v.internal_dimensions && `Inside ${v.internal_dimensions}`, v.capacity_m3 && `${Number(v.capacity_m3)} m³`, v.payload_kg && `${v.payload_kg} kg payload`, v.tail_lift && "Tail lift"].filter(Boolean).join(" · ") || "No size details"}</p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-slate-500">No vehicles listed.</p>}
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Review and approval" icon={ClipboardCheck}>
            <form action={updatePartner} className="space-y-3 text-sm">
              <input type="hidden" name="id" value={p.id} />
              <label className="block"><span className="font-medium">Status</span>
                <select name="status" defaultValue={p.status} className={`${field} mt-1`}>
                  {ALL_PARTNER_STATUSES.map((s) => <option key={s} value={s}>{partnerStatusLabels[s]}</option>)}
                </select>
              </label>
              <label className="block"><span className="font-medium">Message to partner</span>
                <span className="block text-xs text-slate-500">Shown in their portal, e.g. what documents you need.</span>
                <textarea name="message_to_partner" defaultValue={p.message_to_partner ?? ""} rows={3} maxLength={1000} className={`${field} mt-1`} />
              </label>
              <label className="block"><span className="font-medium">Internal note</span>
                <span className="block text-xs text-slate-500">Only staff see this (documents checked, references, etc).</span>
                <textarea name="admin_note" defaultValue={p.admin_note ?? ""} rows={3} maxLength={2000} className={`${field} mt-1`} />
              </label>
              <button className={`${btn.primary} w-full`}>Save</button>
              <p className="text-xs text-slate-500">Only approved partners can see and accept jobs. No email is sent: let the partner know by phone or email.</p>
            </form>
          </Card>
          <Card title="Jobs" icon={Wallet}>
            <dl className="divide-y divide-slate-100 text-sm">
              {row("Jobs accepted", (jobs ?? []).length)}{row("Completed", done.length)}{row("Completed, unpaid", formatNZD(unpaid))}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}

export default function PartnerDetailPage({ params }: PageProps<"/admin/partners/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><Detail params={params} /></Suspense>;
}
