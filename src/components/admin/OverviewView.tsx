import Link from "next/link";
import { AlertTriangle, ArrowRight, CalendarDays, CalendarCheck, Clock, Coffee, DollarSign, Inbox, MapPin, Phone, Truck, Wallet } from "lucide-react";
import { formatNZD } from "@/lib/settings";
import { ago, buildOverview, firstStop, lastStop, latestQuote, relativeDay } from "@/lib/admin/overview";
import { Card, EmptyState, Initials, PageHeader, ServiceBadge, Stat, StatusBadge, TestBadge, btn, shortAddress } from "./ui";

type Ov = ReturnType<typeof buildOverview>;

const greet = (now: Date) => {
  const h = Number(new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", hour: "numeric", hourCycle: "h23" }).format(now));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};
const longDate = (iso: string) =>
  new Intl.DateTimeFormat("en-NZ", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)).replace(",", "");
const tone = { red: "bg-red-500", amber: "bg-amber-500", blue: "bg-blue-500" };

export function OverviewView({ ov, today, name, now = new Date() }: { ov: Ov; today: string; name: string; now?: Date }) {
  const first = name.split(" ")[0];
  const maxJobs = Math.max(1, ...ov.week.map((d) => d.jobs));
  return (
    <>
      <PageHeader title={`${greet(now)}, ${first}`} subtitle={longDate(today)}
        actions={<><Link href="/admin/calendar" className={btn.secondary}><CalendarDays aria-hidden className="h-4 w-4" />Calendar</Link>
          <Link href="/admin/bookings?tab=new" className={btn.primary}><Inbox aria-hidden className="h-4 w-4" />New requests</Link></>} />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Stat label="New requests" value={ov.stats.newRequests} hint="Waiting for a reply or price check" icon={Inbox} href="/admin/bookings?tab=new" tone="blue" />
        <Stat label="Awaiting deposit" value={ov.stats.awaitingDeposit} hint="Held, not yet paid" icon={Wallet} href="/admin/bookings?tab=held" tone="orange" />
        <Stat label="Jobs this week" value={ov.stats.jobsThisWeek} hint="Held or confirmed, Mon to Sun" icon={CalendarCheck} href="/admin/calendar" tone="green" />
        <Stat label="Booked, next 30 days" value={formatNZD(ov.stats.bookedValue30)} hint="Latest quote totals" icon={DollarSign} tone="slate" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3 [&>*]:min-w-0">
        <div className="space-y-6 xl:col-span-2">
          <Card title={`Today · ${ov.todayJobs.length} job${ov.todayJobs.length === 1 ? "" : "s"}`} icon={Truck} pad={false}
            actions={<Link href="/admin/calendar" className="text-sm font-medium text-brand-blue hover:underline">Week view</Link>}>
            {ov.todayJobs.length === 0 ? (
              <EmptyState icon={Coffee} title="No jobs today">Jobs with today&apos;s date show here with their crew and truck.</EmptyState>
            ) : (
              <ul className="divide-y divide-slate-100">
                {ov.todayJobs.map(({ booking: b, crew }) => {
                  const from = firstStop(b), to = lastStop(b);
                  return (
                    <li key={b.id}>
                      <Link href={`/admin/bookings/${b.reference}`} className="flex gap-4 px-4 py-3 hover:bg-slate-50 sm:px-5">
                        <div className="w-16 shrink-0 text-center">
                          <p className="text-sm font-bold text-slate-900">{b.start_time ?? "TBC"}</p>
                          <ServiceBadge service={b.service} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">{b.customers?.full_name}{b.is_test && <TestBadge />}</p>
                          {from && <p className="mt-0.5 flex min-w-0 items-center gap-1 text-sm text-slate-600"><MapPin aria-hidden className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">{shortAddress(from.address)}{to && to !== from ? ` → ${shortAddress(to.address)}` : ""}</span></p>}
                          <p className={`mt-1 text-xs font-medium ${crew.length ? "text-slate-500" : "text-red-600"}`}>
                            {crew.length ? crew.join(" · ") : "No crew or truck assigned"}
                          </p>
                        </div>
                        <div className="hidden shrink-0 sm:block"><StatusBadge status={b.status} /></div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="Needs attention" icon={AlertTriangle} pad={false}
            actions={ov.attention.length > 0 ? <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs font-bold text-orange-800">{ov.attention.length}</span> : undefined}>
            {ov.attention.length === 0 ? (
              <EmptyState icon={CalendarCheck} title="All caught up">New requests, price checks and unassigned jobs show here.</EmptyState>
            ) : (
              <ul className="divide-y divide-slate-100">
                {ov.attention.slice(0, 8).map((a, i) => (
                  <li key={`${a.booking.id}-${i}`}>
                    <Link href={`/admin/bookings/${a.booking.reference}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5">
                      <span aria-hidden className={`h-2 w-2 shrink-0 rounded-full ${tone[a.tone]}`} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{a.booking.customers?.full_name} <span className="font-normal text-slate-500">· {relativeDay(a.booking.move_date, today)}</span></p>
                        <p className="truncate text-sm text-slate-600">{a.reason}</p>
                      </div>
                      <span className="hidden text-xs text-slate-400 sm:block">{ago(a.booking.created_at, now)}</span>
                      <ArrowRight aria-hidden className="h-4 w-4 shrink-0 text-slate-300" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Next 7 days" icon={CalendarDays}>
            <ul className="space-y-2">
              {ov.week.map((d) => (
                <li key={d.date}>
                  <Link href={`/admin/calendar?week=${d.date}`} className="flex items-center gap-3 rounded-lg px-1 py-1 hover:bg-slate-50">
                    <span className={`w-20 shrink-0 text-sm ${d.date === today ? "font-bold text-brand-blue" : "text-slate-700"}`}>{relativeDay(d.date, today)}</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span className="block h-full rounded-full bg-brand-blue" style={{ width: `${(d.jobs / maxJobs) * 100}%` }} />
                    </span>
                    <span className="w-14 shrink-0 text-right text-sm font-semibold text-slate-900">{d.jobs} job{d.jobs === 1 ? "" : "s"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>

          <Card title="Latest enquiries" icon={Clock} pad={false} actions={<Link href="/admin/bookings" className="text-sm font-medium text-brand-blue hover:underline">All</Link>}>
            {ov.recent.length === 0 ? <EmptyState icon={Inbox} title="No enquiries yet">Website bookings and quote requests will appear here.</EmptyState> : (
              <ul className="divide-y divide-slate-100">
                {ov.recent.map((b) => {
                  const q = latestQuote(b);
                  return (
                    <li key={b.id}>
                      <Link href={`/admin/bookings/${b.reference}`} className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 sm:px-5">
                        <Initials name={b.customers?.full_name} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">{b.customers?.full_name}</p>
                          <p className="truncate text-xs text-slate-500">{ago(b.created_at, now)} · {relativeDay(b.move_date, today)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-slate-900">{q?.total_cents != null ? formatNZD(q.total_cents) : "–"}</p>
                          <StatusBadge status={b.status} />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card title="Quick links">
            <div className="grid grid-cols-2 gap-2 text-sm">
              <Link href="/admin/team" className={btn.secondary}>Team &amp; trucks</Link>
              <Link href="/admin/pricing" className={btn.secondary}>Pricing</Link>
              <Link href="/admin/website" className={btn.secondary}>Website</Link>
              <a href="/" target="_blank" rel="noreferrer" className={btn.secondary}>View site</a>
            </div>
            <p className="mt-3 flex items-center gap-1 text-xs text-slate-500"><Phone aria-hidden className="h-3 w-3" />Phone bookings: coming soon</p>
          </Card>
        </div>
      </div>
    </>
  );
}
