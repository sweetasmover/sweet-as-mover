import Link from "next/link";
import { Ban, Bell, CheckCircle2, Clock, Handshake, Plus, Search, Send, Truck, Wallet } from "lucide-react";
import { Card, EmptyState, PageHeader, Stat, btn, field } from "./ui";
import { OfferStatusBadge } from "./PartnerBits";
import { formatNZD } from "@/lib/settings";
import { relativeDay } from "@/lib/admin/overview";
import { jobTypeLabels } from "@/lib/partners/constants";
import { route } from "@/lib/partners/summary";
import { unpaidByPartner } from "@/lib/partners/dispatch";

type Action = (fd: FormData) => void | Promise<void>;
export type AdminOffer = {
  id: string; reference: string; job_type: string; region: string; from_area: string; to_area: string | null; move_date: string;
  start_time: string | null; payout_cents: number; customer_price_cents: number | null; status: string; partner_id: string | null;
  offered_to: string | null; payout_id: string | null; partner: { business_name: string } | null; offered: { business_name: string } | null;
  bookings: { reference: string } | null;
};
export type AdminPayout = { id: string; amount_cents: number; paid_on: string; reference: string | null; note: string | null; partners: { business_name: string } | null };
export type PartnerOption = { id: string; business_name: string };

export const DISPATCH_TABS = [
  { key: "open", label: "Open", statuses: ["open"] },
  { key: "assigned", label: "Assigned", statuses: ["assigned", "in_progress"] },
  { key: "completed", label: "Completed", statuses: ["completed"] },
  { key: "cancelled", label: "Cancelled", statuses: ["cancelled"] },
  { key: "payouts", label: "Payouts", statuses: [] as string[] },
];

const notices: Record<string, string> = {
  created: "Job offer posted. Approved partners can see it now.", assigned: "Job assigned.", notopen: "That job was no longer open, so it wasn't assigned.",
  paid: "Payment recorded and the jobs are marked paid.", nothing: "There were no unpaid jobs to include.", error: "Something went wrong. Please try again.",
};

export function DispatchView({ offers, partners, payouts, tab, notice, today, actions, alerts }: {
  offers: AdminOffer[]; partners: PartnerOption[]; payouts: AdminPayout[]; tab: string; notice?: string; today: string;
  actions: { assign: Action; cancel: Action; complete: Action; recordPayout: Action };
  alerts?: { held: number; sent: number; emailOn: boolean };
}) {
  const t = DISPATCH_TABS.find((x) => x.key === tab) ?? DISPATCH_TABS[0];
  const count = (s: string[]) => offers.filter((o) => s.includes(o.status)).length;
  const unpaid = unpaidByPartner(offers);
  const unpaidTotal = unpaid.reduce((s, g) => s + g.totalCents, 0);
  const partnerName = (id: string) => partners.find((p) => p.id === id)?.business_name ?? offers.find((o) => o.partner_id === id)?.partner?.business_name ?? "Partner";
  const rows = offers.filter((o) => t.statuses.includes(o.status)).sort((a, b) => (t.key === "completed" || t.key === "cancelled" ? b.move_date.localeCompare(a.move_date) : a.move_date.localeCompare(b.move_date)));

  return (
    <>
      <PageHeader title="Dispatch Centre" subtitle="Offer jobs to Moving Partners, track who's doing what, and record payments."
        actions={<Link href="/admin/dispatch/new" className={btn.primary}><Plus aria-hidden className="h-4 w-4" />New job offer</Link>} />
      {notice && notices[notice] && <p role="status" className="mb-4 rounded-lg bg-sky-50 px-4 py-2 text-sm font-medium text-sky-900">{notices[notice]}</p>}
      {alerts && !alerts.emailOn && alerts.held > 0 && (
        <p className="mb-4 flex items-start gap-2 rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-900"><Bell aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
          {alerts.held} partner alert{alerts.held === 1 ? " is" : "s are"} queued but not sent, because email alerts aren&apos;t switched on yet. Partners still see new jobs (with a &ldquo;New&rdquo; badge) when they open the portal.</p>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open offers" value={count(["open"])} icon={Search} href="/admin/dispatch?tab=open" />
        <Stat label="With partners" value={count(["assigned", "in_progress"])} icon={Truck} href="/admin/dispatch?tab=assigned" tone="orange" />
        <Stat label="Owed to partners" value={formatNZD(unpaidTotal)} icon={Wallet} href="/admin/dispatch?tab=payouts" tone="green" hint="Completed, not yet paid" />
        <Stat label="Approved partners" value={partners.length} icon={Handshake} href="/admin/partners?tab=approved" tone="slate" />
      </div>
      <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg bg-slate-100 p-1 text-sm">
        {DISPATCH_TABS.map((x) => (
          <Link key={x.key} href={`/admin/dispatch?tab=${x.key}`} aria-current={x.key === t.key ? "page" : undefined}
            className={`whitespace-nowrap rounded-md px-3 py-1.5 font-medium ${x.key === t.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-600"}`}>
            {x.label} {x.key !== "payouts" && <span className="ml-1 text-xs text-slate-500">{count(x.statuses)}</span>}
          </Link>
        ))}
      </div>

      {t.key === "payouts" ? (
        <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
          <Card title="Ready to pay" icon={Wallet}>
            {unpaid.length ? (
              <ul className="space-y-4">
                {unpaid.map((g) => (
                  <li key={g.partnerId} className="rounded-lg border border-slate-200 p-3">
                    <div className="flex items-center justify-between gap-3"><p className="font-semibold">{partnerName(g.partnerId)}</p><p className="text-lg font-bold">{formatNZD(g.totalCents)}</p></div>
                    <p className="text-xs text-slate-500">{g.jobIds.length} completed job{g.jobIds.length === 1 ? "" : "s"}: {offers.filter((o) => g.jobIds.includes(o.id)).map((o) => o.reference).join(", ")}</p>
                    <form action={actions.recordPayout} className="mt-3 flex flex-wrap items-end gap-2 text-sm">
                      <input type="hidden" name="partner" value={g.partnerId} />
                      <input type="hidden" name="jobs" value={g.jobIds.join(",")} />
                      <label className="flex-1"><span className="text-xs font-medium text-slate-600">Paid on</span><input type="date" name="paid_on" defaultValue={today} required className={field} /></label>
                      <label className="flex-1"><span className="text-xs font-medium text-slate-600">Bank reference</span><input name="reference" maxLength={60} className={field} placeholder="Optional" /></label>
                      <button className={btn.primary}><CheckCircle2 aria-hidden className="h-4 w-4" />Record payment</button>
                    </form>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={Wallet} title="Nothing owed right now">Completed jobs appear here until you record a payment.</EmptyState>}
            <p className="mt-4 text-xs text-slate-500">Pay partners by bank transfer as usual, then record it here. The website never moves money.</p>
          </Card>
          <Card title="Payment history" icon={Clock} pad={false}>
            {payouts.length ? (
              <ul className="divide-y divide-slate-100 text-sm">
                {payouts.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div><p className="font-semibold">{p.partners?.business_name}</p><p className="text-xs text-slate-500">{relativeDay(p.paid_on, today)}{p.reference ? ` · ${p.reference}` : ""}{p.note ? ` · ${p.note}` : ""}</p></div>
                    <p className="font-bold">{formatNZD(p.amount_cents)}</p>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={Clock} title="No payments recorded yet" />}
          </Card>
        </div>
      ) : (
        <Card pad={false}>
          {rows.length ? (
            <ul className="divide-y divide-slate-100">
              {rows.map((o) => (
                <li key={o.id} className="flex flex-col gap-3 px-4 py-3 xl:flex-row xl:items-center">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">{route(o)}<OfferStatusBadge status={o.status} />
                      {o.status === "completed" && <span className={`text-xs font-semibold ${o.payout_id ? "text-emerald-700" : "text-amber-700"}`}>{o.payout_id ? "Paid" : "Unpaid"}</span>}</p>
                    <p className="text-sm text-slate-500">
                      {relativeDay(o.move_date, today)}{o.start_time ? `, ${o.start_time}` : ""} · {jobTypeLabels[o.job_type]} · <span className="font-mono text-xs">{o.reference}</span>
                      {o.bookings && <> · <Link className="text-brand-blue underline" href={`/admin/bookings/${o.bookings.reference}`}>{o.bookings.reference}</Link></>}
                    </p>
                    <p className="text-sm text-slate-600">
                      {o.partner ? <>Partner: <span className="font-medium">{o.partner.business_name}</span></> : o.offered ? <>Offered only to <span className="font-medium">{o.offered.business_name}</span></> : "Open to all approved partners"}
                    </p>
                  </div>
                  <div className="text-left xl:text-right">
                    <p className="font-bold">{formatNZD(o.payout_cents)} <span className="text-xs font-normal text-slate-500">payout</span></p>
                    {o.customer_price_cents != null && <p className="text-xs text-slate-500">Customer {formatNZD(o.customer_price_cents)} · margin {formatNZD(o.customer_price_cents - o.payout_cents)}</p>}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {o.status === "open" && partners.length > 0 && (
                      <form action={actions.assign} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={o.id} />
                        <select name="partner" aria-label="Assign to partner" defaultValue={o.offered_to ?? ""} required className={`${field} w-40 py-1.5`}>
                          <option value="" disabled>Assign to…</option>
                          {partners.map((p) => <option key={p.id} value={p.id}>{p.business_name}</option>)}
                        </select>
                        <button className={btn.secondary}><Send aria-hidden className="h-4 w-4" />Assign</button>
                      </form>
                    )}
                    {(o.status === "assigned" || o.status === "in_progress") && (
                      <form action={actions.complete}><input type="hidden" name="id" value={o.id} /><button className={btn.secondary}><CheckCircle2 aria-hidden className="h-4 w-4" />Mark complete</button></form>
                    )}
                    {(o.status === "open" || o.status === "assigned") && (
                      <form action={actions.cancel}><input type="hidden" name="id" value={o.id} /><button className={btn.danger}><Ban aria-hidden className="h-4 w-4" />Cancel</button></form>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : <EmptyState icon={Truck} title="No jobs here">{t.key === "open" ? <Link href="/admin/dispatch/new" className="font-semibold text-brand-blue underline">Post a job offer</Link> : null}</EmptyState>}
        </Card>
      )}
    </>
  );
}
