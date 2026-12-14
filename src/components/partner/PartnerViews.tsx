import Link from "next/link";
import { AlertCircle, Briefcase, CalendarDays, CheckCircle2, Clock, MapPin, Package, Phone, Search, Truck, Users, Wallet } from "lucide-react";
import { EmptyState, Stat } from "@/components/admin/ui";
import { formatNZD } from "@/lib/settings";
import { relativeDay } from "@/lib/admin/overview";
import { jobTypeLabels, offerStatusLabels, partnerStatusHelp, partnerStatusLabels, partnerStatusTone } from "@/lib/partners/constants";
import { earningsSummary, newJobCount, route, splitOffers, type OfferPrivate, type PartnerOffer, type PartnerPayout } from "@/lib/partners/summary";
import { SubmitButton } from "./SubmitButton";

type Action = (fd: FormData) => void | Promise<void>;

export function PageTitle({ title, subtitle }: { title: string; subtitle?: React.ReactNode }) {
  return (
    <div className="mb-5">
      <h1 className="text-2xl font-black tracking-tight text-slate-900">{title}</h1>
      {subtitle && <p className="mt-1 text-slate-600">{subtitle}</p>}
    </div>
  );
}

export function StatusBanner({ status, message }: { status: string; message: string | null }) {
  if (status === "approved" && !message) return null;
  return (
    <div className={`mb-5 rounded-xl p-4 ring-1 ${partnerStatusTone[status] ?? "bg-slate-50 ring-slate-200"}`} role="status">
      <p className="flex items-center gap-2 font-bold"><AlertCircle aria-hidden className="h-5 w-5" />{partnerStatusLabels[status] ?? status}</p>
      <p className="mt-1">{partnerStatusHelp[status]}</p>
      {message && <p className="mt-2 rounded-lg bg-white/70 p-3 text-slate-800"><span className="font-semibold">Message from Sweet as Mover:</span> {message}</p>}
      {["submitted", "under_review", "info_required"].includes(status) && <Link href="/partner/documents" className="mt-3 inline-block rounded-full bg-white px-4 py-2 font-semibold text-brand-blue ring-1 ring-brand-blue/30">Upload your documents</Link>}
    </div>
  );
}

const offerTone: Record<string, string> = {
  open: "bg-sky-50 text-brand-blue", assigned: "bg-violet-50 text-violet-700", in_progress: "bg-amber-50 text-amber-800",
  completed: "bg-emerald-50 text-emerald-700", cancelled: "bg-slate-100 text-slate-600",
};

function Fact({ icon: Icon, children }: { icon: typeof Clock; children: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1.5 text-sm text-slate-700"><Icon aria-hidden className="h-4 w-4 text-slate-400" />{children}</span>;
}

export function OfferCard({ o, today, children, details, isNew }: { o: PartnerOffer; today: string; children?: React.ReactNode; details?: OfferPrivate; isNew?: boolean }) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
            {jobTypeLabels[o.job_type] ?? o.job_type}<span aria-hidden>·</span>{o.region}
            {isNew && <span className="rounded-md bg-brand-blue px-1.5 py-0.5 text-[10px] text-white">New</span>}
            {o.is_direct_offer && o.status === "open" && <span className="rounded-md bg-brand-orange/15 px-1.5 py-0.5 text-[10px] text-orange-700">Offered to you</span>}
          </p>
          <h3 className="mt-1 text-lg font-bold leading-snug text-slate-900">{route(o)}</h3>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-2xl font-black text-emerald-700">{formatNZD(o.payout_cents)}</p>
          <p className="text-[11px] text-slate-500">your payout{o.is_mine && o.status === "completed" ? (o.is_paid ? " · paid" : " · unpaid") : ""}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        <Fact icon={CalendarDays}>{relativeDay(o.move_date, today)}{o.start_time ? `, ${o.start_time}` : ""}</Fact>
        {o.est_hours != null && <Fact icon={Clock}>about {Number(o.est_hours)} h</Fact>}
        <Fact icon={Users}>{o.movers_required} mover{o.movers_required === 1 ? "" : "s"}</Fact>
        {o.volume_m3 != null && <Fact icon={Package}>{Number(o.volume_m3)} m³ of goods</Fact>}
        {o.property && <Fact icon={MapPin}>{o.property}</Fact>}
      </div>
      {(o.access_notes || o.equipment) && (
        <div className="mt-3 space-y-1 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
          {o.access_notes && <p><span className="font-semibold">Access:</span> {o.access_notes}</p>}
          {o.equipment && <p><span className="font-semibold">Equipment:</span> {o.equipment}</p>}
        </div>
      )}
      {details && (
        <div className="mt-3 space-y-1.5 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 text-sm">
          <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">Customer details</p>
          {details.customer_name && <p className="font-semibold text-slate-900">{details.customer_name}</p>}
          {details.customer_phone && <p><a href={`tel:${details.customer_phone.replace(/\s/g, "")}`} className="inline-flex items-center gap-1 font-semibold text-brand-blue underline"><Phone aria-hidden className="h-4 w-4" />{details.customer_phone}</a></p>}
          {details.pickup_address && <p><span className="font-semibold">Pick up:</span> {details.pickup_address}</p>}
          {details.dropoff_address && <p><span className="font-semibold">Drop off:</span> {details.dropoff_address}</p>}
          {details.instructions && <p><span className="font-semibold">Instructions:</span> {details.instructions}</p>}
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs text-slate-500">{o.reference}{o.is_mine && <> · <span className={`rounded-md px-1.5 py-0.5 font-semibold ${offerTone[o.status]}`}>{offerStatusLabels[o.status]}</span></>}</span>
        {children}
      </div>
    </article>
  );
}

export function DashboardView({ ownerName, status, message, offers, today, seenAt = null }: { ownerName: string; status: string; message: string | null; offers: PartnerOffer[]; today: string; seenAt?: string | null }) {
  const { available, upcoming } = splitOffers(offers);
  const e = earningsSummary(offers, today);
  const next = upcoming[0];
  return (
    <>
      <PageTitle title={`Kia ora, ${ownerName.split(" ")[0]}`} subtitle={status === "approved" ? "Here's what's happening with your jobs." : undefined} />
      <StatusBanner status={status} message={message} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Jobs available" value={available.length} icon={Search} href="/partner/jobs" hint={newJobCount(offers, seenAt) ? `${newJobCount(offers, seenAt)} new since you last looked` : undefined} />
        <Stat label="Upcoming jobs" value={upcoming.length} icon={Briefcase} href="/partner/my-jobs" tone="orange" />
        <Stat label="Earned this week" value={formatNZD(e.weekCents)} icon={Wallet} href="/partner/earnings" tone="green" />
        <Stat label="Jobs completed" value={e.completedCount} icon={CheckCircle2} tone="slate" />
      </div>
      {next && (
        <section className="mt-6">
          <h2 className="mb-2 font-bold text-slate-900">Your next job</h2>
          <OfferCard o={next} today={today}><Link href="/partner/my-jobs" className="text-sm font-semibold text-brand-blue underline">Open in My jobs</Link></OfferCard>
        </section>
      )}
      {status === "approved" && (
        <section className="mt-6">
          <div className="mb-2 flex items-center justify-between"><h2 className="font-bold text-slate-900">New jobs for you</h2><Link href="/partner/jobs" className="text-sm font-semibold text-brand-blue">See all</Link></div>
          {available.length ? <div className="grid gap-3 md:grid-cols-2">{available.slice(0, 4).map((o) => <OfferCard key={o.id} o={o} today={today}><Link href="/partner/jobs" className="text-sm font-semibold text-brand-blue underline">View and accept</Link></OfferCard>)}</div>
            : <div className="rounded-2xl border border-slate-200 bg-white"><EmptyState icon={Truck} title="No open jobs right now">New jobs appear here as soon as we post them.</EmptyState></div>}
        </section>
      )}
    </>
  );
}

const notices: Record<string, { tone: string; text: string }> = {
  accepted: { tone: "bg-emerald-50 text-emerald-800", text: "Job accepted. You'll find the customer details in My jobs." },
  taken: { tone: "bg-amber-50 text-amber-900", text: "Sorry, another partner accepted that job first." },
  notapproved: { tone: "bg-amber-50 text-amber-900", text: "You can accept jobs once your account is approved." },
  error: { tone: "bg-red-50 text-red-800", text: "Something went wrong. Please try again." },
  started: { tone: "bg-emerald-50 text-emerald-800", text: "Job started. Drive safe!" },
  completed: { tone: "bg-emerald-50 text-emerald-800", text: "Nice work. The job is marked complete and added to your earnings." },
};
export function Notice({ code }: { code?: string }) {
  const n = code ? notices[code] : undefined;
  return n ? <p role="status" className={`mb-4 rounded-xl p-3 font-semibold ${n.tone}`}>{n.text}</p> : null;
}

export function JobsView({ offers, approved, status, message, today, accept, notice, seenAt = null }: { offers: PartnerOffer[]; approved: boolean; status: string; message: string | null; today: string; accept: Action; notice?: string; seenAt?: string | null }) {
  const { available } = splitOffers(offers);
  return (
    <>
      <PageTitle title="Find jobs" subtitle="Approximate locations only. You'll see the customer's details and exact addresses once you accept." />
      <Notice code={notice} />
      {!approved && <StatusBanner status={status} message={message} />}
      {approved && (available.length ? (
        <div className="grid gap-3 md:grid-cols-2">
          {available.map((o) => (
            <OfferCard key={o.id} o={o} today={today} isNew={!!seenAt && o.created_at > seenAt}>
              <form action={accept}>
                <input type="hidden" name="offer" value={o.id} />
                <SubmitButton pending="Accepting…" confirm={`Accept ${route(o)} on ${relativeDay(o.move_date, today)} for ${formatNZD(o.payout_cents)}?`}
                  className="rounded-full bg-brand-orange px-5 py-2 font-bold text-white disabled:opacity-60">Accept job</SubmitButton>
              </form>
            </OfferCard>
          ))}
        </div>
      ) : <div className="rounded-2xl border border-slate-200 bg-white"><EmptyState icon={Search} title="No open jobs right now">Check back soon. New jobs appear here as soon as we post them.</EmptyState></div>)}
    </>
  );
}

export function MyJobsView({ offers, privates, today, update, notice }: { offers: PartnerOffer[]; privates: Record<string, OfferPrivate>; today: string; update: Action; notice?: string }) {
  const { upcoming, completed } = splitOffers(offers);
  return (
    <>
      <PageTitle title="My jobs" />
      <Notice code={notice} />
      <section>
        <h2 className="mb-2 font-bold text-slate-900">Upcoming</h2>
        {upcoming.length ? <div className="grid gap-3 md:grid-cols-2">{upcoming.map((o) => (
          <OfferCard key={o.id} o={o} today={today} details={privates[o.id]}>
            <form action={update}>
              <input type="hidden" name="offer" value={o.id} />
              <input type="hidden" name="next" value={o.status === "assigned" ? "in_progress" : "completed"} />
              {o.status === "assigned"
                ? <SubmitButton pending="Starting…" className="rounded-full bg-brand-blue px-5 py-2 font-bold text-white disabled:opacity-60">Start job</SubmitButton>
                : <SubmitButton pending="Saving…" confirm="Mark this job as complete?" className="rounded-full bg-emerald-600 px-5 py-2 font-bold text-white disabled:opacity-60">Mark complete</SubmitButton>}
            </form>
          </OfferCard>
        ))}</div> : <div className="rounded-2xl border border-slate-200 bg-white"><EmptyState icon={Briefcase} title="No upcoming jobs"><Link href="/partner/jobs" className="font-semibold text-brand-blue underline">Find a job</Link></EmptyState></div>}
      </section>
      {completed.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-2 font-bold text-slate-900">Completed</h2>
          <div className="grid gap-3 md:grid-cols-2">{completed.slice(0, 20).map((o) => <OfferCard key={o.id} o={o} today={today} />)}</div>
        </section>
      )}
    </>
  );
}

export function EarningsView({ offers, payouts, today }: { offers: PartnerOffer[]; payouts: PartnerPayout[]; today: string }) {
  const e = earningsSummary(offers, today);
  const { completed } = splitOffers(offers);
  return (
    <>
      <PageTitle title="Earnings" subtitle="Payouts are shown excluding GST and are paid regularly by bank transfer." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="This week" value={formatNZD(e.weekCents)} icon={CalendarDays} tone="green" />
        <Stat label="Waiting to be paid" value={formatNZD(e.unpaidCents)} icon={Clock} tone="orange" />
        <Stat label="Paid to date" value={formatNZD(e.paidCents)} icon={Wallet} />
        <Stat label="Jobs completed" value={e.completedCount} icon={CheckCircle2} tone="slate" />
      </div>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <h2 className="border-b border-slate-100 px-4 py-3 font-bold">Completed jobs</h2>
        {completed.length ? (
          <ul className="divide-y divide-slate-100">{completed.map((o) => (
            <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0"><p className="truncate font-semibold">{route(o)}</p><p className="text-xs text-slate-500">{relativeDay(o.move_date, today)} · {o.reference}</p></div>
              <div className="text-right"><p className="font-bold">{formatNZD(o.payout_cents)}</p>
                <p className={`text-xs font-semibold ${o.is_paid ? "text-emerald-700" : "text-amber-700"}`}>{o.is_paid ? "Paid" : "Unpaid"}</p></div>
            </li>
          ))}</ul>
        ) : <EmptyState icon={Wallet} title="No completed jobs yet" />}
      </section>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
        <h2 className="border-b border-slate-100 px-4 py-3 font-bold">Payments received</h2>
        {payouts.length ? (
          <ul className="divide-y divide-slate-100">{payouts.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
              <div><p className="font-semibold">{relativeDay(p.paid_on, today)}</p>{(p.reference || p.note) && <p className="text-xs text-slate-500">{[p.reference, p.note].filter(Boolean).join(" · ")}</p>}</div>
              <p className="font-bold text-emerald-700">{formatNZD(p.amount_cents)}</p>
            </li>
          ))}</ul>
        ) : <EmptyState icon={Wallet} title="No payments yet" />}
      </section>
    </>
  );
}
