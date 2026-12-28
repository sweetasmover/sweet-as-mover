import Link from "next/link";
import { ArrowRight, Inbox, MapPin, Search } from "lucide-react";
import { formatNZD } from "@/lib/settings";
import { ago, firstStop, lastStop, latestQuote, relativeDay, type OvBooking } from "@/lib/admin/overview";
import { TABS } from "@/lib/admin/bookingTabs";
import { QuoteBadge } from "./quotes/QuotePanel";
import { Card, EmptyState, Initials, PageHeader, ServiceBadge, StatusBadge, TestBadge, btn, field, shortAddress } from "./ui";

export type ListBooking = OvBooking & { customers: { full_name: string; phone: string | null; email?: string | null } | null };

function Route({ b }: { b: ListBooking }) {
  const from = firstStop(b), to = lastStop(b);
  if (!from) return <span className="text-slate-400">–</span>;
  return <span className="flex items-center gap-1"><MapPin aria-hidden className="h-3.5 w-3.5 shrink-0 text-slate-400" />{shortAddress(from.address)}{to && to !== from ? ` → ${shortAddress(to.address)}` : ""}</span>;
}
const price = (b: ListBooking) => { const q = latestQuote(b); return q?.total_cents != null ? formatNZD(q.total_cents) : "Quote needed"; };

export function BookingsView({ rows, counts, tab, q, service, today, quotes = {}, now = new Date() }: {
  rows: ListBooking[]; counts: Record<string, number>; tab: string; q: string; service: string; today: string; quotes?: Record<string, string>; now?: Date;
}) {
  const qs = (t: string) => { const p = new URLSearchParams(); if (t !== "all") p.set("tab", t); if (q) p.set("q", q); if (service) p.set("service", service); const s = p.toString(); return `/admin/bookings${s ? `?${s}` : ""}`; };
  return (
    <>
      <PageHeader title="Bookings" subtitle="Every enquiry, quote and job in one place." />
      <div className="-mx-4 mb-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <nav aria-label="Filter by stage" className="flex w-max gap-1 rounded-xl bg-slate-200/60 p-1">
          {TABS.map((t) => {
            const on = t.key === tab;
            return (
              <Link key={t.key} href={qs(t.key)} aria-current={on ? "page" : undefined}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition ${on ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>
                {t.label}<span className={`rounded-full px-1.5 text-xs ${on ? "bg-sky-100 text-brand-blue" : "bg-slate-300/60 text-slate-600"}`}>{counts[t.key] ?? 0}</span>
              </Link>
            );
          })}
        </nav>
      </div>
      <form role="search" className="mb-4 flex flex-col gap-2 sm:flex-row">
        {tab !== "all" && <input type="hidden" name="tab" value={tab} />}
        <label className="relative flex-1">
          <span className="sr-only">Search bookings</span>
          <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input name="q" defaultValue={q} placeholder="Search name, phone, email, address or reference" className={`${field} pl-9`} />
        </label>
        <select name="service" defaultValue={service} aria-label="Service" className={`${field} sm:w-44`}>
          <option value="">All services</option><option value="fixed">Fixed price</option><option value="hourly">Hourly</option><option value="helpers">Helper hire</option>
        </select>
        <button className={btn.primary}>Search</button>
      </form>

      <Card pad={false}>
        {rows.length === 0 ? (
          <EmptyState icon={Inbox} title={q || service ? "No matches" : "Nothing here yet"}>{q || service ? "Try a different search or filter." : "Bookings in this stage will show here."}</EmptyState>
        ) : (
          <>
            <ul className="divide-y divide-slate-100 xl:hidden">
              {rows.map((b) => (
                <li key={b.id}>
                  <Link href={`/admin/bookings/${b.reference}`} className="flex gap-3 px-4 py-3 active:bg-slate-50">
                    <Initials name={b.customers?.full_name} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="truncate font-semibold text-slate-900">{b.customers?.full_name}</p>
                        <p className="shrink-0 text-sm font-semibold text-slate-900">{price(b)}</p>
                      </div>
                      <p className="truncate text-sm text-slate-600"><Route b={b} /></p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <StatusBadge status={b.status} />{quotes[b.id] && <QuoteBadge status={quotes[b.id]} full />}<ServiceBadge service={b.service} />
                        <span className="text-xs text-slate-500">{relativeDay(b.move_date, today)}</span>{b.is_test && <TestBadge />}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr><th className="px-5 py-3 font-medium">Customer</th><th className="px-3 py-3 font-medium">Move</th><th className="px-3 py-3 font-medium">Service</th><th className="px-3 py-3 font-medium">Price</th><th className="px-3 py-3 font-medium">Status</th><th className="px-3 py-3 font-medium">Received</th><th className="w-8" /></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((b) => {
                    const lq = latestQuote(b);
                    return (
                      <tr key={b.id} className="group relative hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="flex items-center gap-3">
                            <Initials name={b.customers?.full_name} />
                            <div className="min-w-0">
                              <Link href={`/admin/bookings/${b.reference}`} className="font-semibold text-slate-900 after:absolute after:inset-0">{b.customers?.full_name}</Link>
                              <p className="flex items-center gap-1.5 text-xs text-slate-500"><span className="font-mono">{b.reference}</span>{b.is_test && <TestBadge />}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3"><p className="font-medium text-slate-900">{relativeDay(b.move_date, today)}{b.start_time ? `, ${b.start_time}` : ""}</p><p className="text-xs text-slate-500"><Route b={b} /></p></td>
                        <td className="px-3 py-3"><ServiceBadge service={b.service} /></td>
                        <td className="px-3 py-3 font-semibold text-slate-900">{price(b)}{lq?.kind === "fixed_provisional" && <span className="block text-xs font-normal text-amber-700">Provisional</span>}</td>
                        <td className="px-3 py-3"><StatusBadge status={b.status} />{quotes[b.id] && <span className="mt-1 block"><QuoteBadge status={quotes[b.id]} full /></span>}</td>
                        <td className="px-3 py-3 text-slate-500">{ago(b.created_at, now)}</td>
                        <td className="pr-4"><ArrowRight aria-hidden className="h-4 w-4 text-slate-300 group-hover:text-brand-blue" /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </>
  );
}
