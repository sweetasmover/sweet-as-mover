import type { Metadata } from "next";
import Link from "next/link";
import { Bell, FileText, KeyRound, LogOut } from "lucide-react";
import { requirePartner } from "@/lib/partners/auth";
import { userClient } from "@/lib/supabase/server";
import { PageTitle, StatusBanner } from "@/components/partner/PartnerViews";
import { partnerStatusLabels } from "@/lib/partners/constants";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";
import { partnerSignOut, saveMyAlerts } from "../actions";

export const metadata: Metadata = { title: "Account" };

export default async function PartnerAccount({ searchParams }: PageProps<"/partner/account">) {
  const [me, sp] = await Promise.all([requirePartner(), searchParams]);
  const sb = await userClient();
  const [{ data: p }, { data: vehicles }, site] = await Promise.all([
    sb.from("partners").select("business_name, trading_name, owner_name, nzbn, gst_registered, address, mobile, email, regions, services, status, notify_email, notify_sms").eq("id", me.partnerId).single(),
    sb.from("partner_vehicles_public").select("id, vehicle_type, registration, make_model, tail_lift"),
    getSite(),
  ]);
  const row = (k: string, v: React.ReactNode) => (v ? <div className="flex justify-between gap-4 py-2"><dt className="text-slate-500">{k}</dt><dd className="text-right font-medium">{v}</dd></div> : null);
  return (
    <>
      <PageTitle title="Account" />
      <StatusBanner status={me.status} message={me.message} />
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">Business details</h2>
        <dl className="mt-2 divide-y divide-slate-100 text-sm">
          {row("Status", partnerStatusLabels[p?.status ?? ""] ?? p?.status)}
          {row("Business", p?.business_name)}{row("Trading as", p?.trading_name)}{row("Owner", p?.owner_name)}
          {row("Mobile", p?.mobile)}{row("Email", p?.email)}{row("Address", p?.address)}{row("NZBN", p?.nzbn)}
          {row("GST registered", p ? (p.gst_registered ? "Yes" : "No") : null)}
          {row("Areas", p?.regions?.join(", "))}{row("Services", p?.services?.join(", "))}
        </dl>
      </section>
      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="flex items-center gap-2 font-bold"><Bell aria-hidden className="h-4 w-4 text-slate-400" />Job alerts</h2>
        {sp.n === "alerts" && <p role="status" className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800">Alert settings saved.</p>}
        <form action={saveMyAlerts} className="mt-3 space-y-3">
          <label className="flex items-start gap-3"><input type="checkbox" name="email" defaultChecked={p?.notify_email ?? true} className="mt-1 h-5 w-5 accent-brand-blue" />
            <span><span className="font-semibold">Email me new jobs in my areas</span><span className="block text-sm text-slate-500">Sent to {p?.email}</span></span></label>
          <label className="flex items-start gap-3"><input type="checkbox" name="sms" defaultChecked={p?.notify_sms ?? false} className="mt-1 h-5 w-5 accent-brand-blue" />
            <span><span className="font-semibold">Text me new jobs</span><span className="block text-sm text-slate-500">Sent to {p?.mobile}. Text alerts are coming soon.</span></span></label>
          <button className="rounded-full bg-brand-blue px-5 py-2 font-semibold text-white">Save alert settings</button>
        </form>
      </section>
      <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-bold">Vehicles</h2>
        <ul className="mt-2 divide-y divide-slate-100 text-sm">
          {(vehicles ?? []).map((v) => <li key={v.id} className="py-2"><span className="font-medium">{v.vehicle_type}</span>{v.make_model ? ` · ${v.make_model}` : ""}{v.registration ? ` · ${v.registration}` : ""}{v.tail_lift ? " · tail lift" : ""}</li>)}
          {!vehicles?.length && <li className="py-2 text-slate-500">No vehicles on file.</li>}
        </ul>
      </section>
      <p className="mt-4 text-sm text-slate-600">To change your details or vehicles, call us on <a href={phoneHref(site.phone)} className="font-semibold text-brand-blue underline">{site.phone}</a> or email <a href={`mailto:${site.email}`} className="font-semibold text-brand-blue underline">{site.email}</a>.</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/partner/documents" className="inline-flex items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-5 py-2 font-semibold"><FileText aria-hidden className="h-4 w-4" />Documents</Link>
        <Link href="/partner/set-password" className="inline-flex items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-5 py-2 font-semibold"><KeyRound aria-hidden className="h-4 w-4" />Change password</Link>
        <form action={partnerSignOut}><button className="inline-flex items-center gap-2 rounded-full border-2 border-slate-300 bg-white px-5 py-2 font-semibold"><LogOut aria-hidden className="h-4 w-4" />Sign out</button></form>
      </div>
    </>
  );
}
