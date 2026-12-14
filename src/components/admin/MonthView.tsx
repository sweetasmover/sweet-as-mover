import Link from "next/link";
import { CalendarX2, ChevronLeft, ChevronRight, Wrench } from "lucide-react";
import { addDays, mondayOf, startMinutes } from "@/lib/admin/overview";
import { monthGrid, monthOf, shiftMonth } from "@/lib/admin/month";
export { monthGrid, monthOf, shiftMonth };
import { Card, EmptyState, PageHeader, ServiceBadge, StatusBadge, TestBadge } from "./ui";

export type CalJob = { id: string; reference: string; status: string; service: string; start_time: string | null; move_date: string; is_test: boolean; name: string };
export type CalBlock = { date: string; label: string };

export const chipTone: Record<string, string> = {
  request: "bg-blue-50 text-blue-800 border-blue-500", needs_review: "bg-amber-50 text-amber-900 border-amber-500",
  quoted: "bg-violet-50 text-violet-800 border-violet-500", held: "bg-orange-50 text-orange-900 border-orange-500",
  confirmed: "bg-emerald-50 text-emerald-800 border-emerald-500", in_progress: "bg-teal-50 text-teal-800 border-teal-500",
  completed: "bg-slate-100 text-slate-700 border-slate-400",
};
const dotTone: Record<string, string> = {
  request: "bg-blue-500", needs_review: "bg-amber-500", quoted: "bg-violet-500", held: "bg-orange-500",
  confirmed: "bg-emerald-500", in_progress: "bg-teal-500", completed: "bg-slate-400",
};

const monthTitle = (month: string) => new Intl.DateTimeFormat("en-NZ", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-15T12:00:00Z`));
const longDay = (iso: string) => new Intl.DateTimeFormat("en-NZ", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)).replace(",", "");

export function ViewSwitch({ view, week, month }: { view: "week" | "month"; week: string; month: string }) {
  const tab = (v: "week" | "month", href: string, label: string) => (
    <Link href={href} aria-current={view === v ? "page" : undefined}
      className={`rounded-md px-3 py-1.5 text-sm font-semibold ${view === v ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{label}</Link>
  );
  return <div className="flex rounded-lg bg-slate-200/70 p-1">{tab("week", `/admin/calendar?week=${week}`, "Week")}{tab("month", `/admin/calendar?view=month&month=${month}`, "Month")}</div>;
}

export function PeriodNav({ prev, next, todayHref, label }: { prev: string; next: string; todayHref: string; label: string }) {
  return (
    <div className="flex rounded-lg border border-slate-300 bg-white shadow-sm">
      <Link aria-label={`Previous ${label}`} className="px-3 py-2 hover:bg-slate-50" href={prev}><ChevronLeft aria-hidden className="h-4 w-4" /></Link>
      <Link className="border-x border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50" href={todayHref}>Today</Link>
      <Link aria-label={`Next ${label}`} className="px-3 py-2 hover:bg-slate-50" href={next}><ChevronRight aria-hidden className="h-4 w-4" /></Link>
    </div>
  );
}

export function MonthView({ month, today, selected, jobs, blocks }: { month: string; today: string; selected: string; jobs: CalJob[]; blocks: CalBlock[] }) {
  const days = monthGrid(month);
  const byDay = new Map<string, CalJob[]>();
  for (const j of [...jobs].sort((a, b) => startMinutes(a.start_time) - startMinutes(b.start_time))) byDay.set(j.move_date, [...(byDay.get(j.move_date) ?? []), j]);
  const blocksOn = (d: string) => blocks.filter((b) => b.date === d);
  const inMonth = (d: string) => monthOf(d) === month;
  const href = (m: string, day?: string) => `/admin/calendar?view=month&month=${m}${day ? `&day=${day}` : ""}`;
  const total = jobs.filter((j) => inMonth(j.move_date)).length;
  const selJobs = byDay.get(selected) ?? [];
  const selBlocks = blocksOn(selected);

  return (
    <>
      <PageHeader title="Calendar" subtitle={`${monthTitle(month)} · ${total} job${total === 1 ? "" : "s"}`}
        actions={<><ViewSwitch view="month" week={mondayOf(inMonth(today) ? today : `${month}-01`)} month={month} />
          <PeriodNav label="month" prev={href(shiftMonth(month, -1))} next={href(shiftMonth(month, 1))} todayHref={href(monthOf(today))} /></>} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50 text-center text-xs font-semibold uppercase tracking-wide text-slate-500">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="py-2"><span className="sm:hidden">{d[0]}</span><span className="hidden sm:inline">{d}</span></div>)}
        </div>
        <div className="grid grid-cols-7">
          {days.map((d, i) => {
            const list = byDay.get(d) ?? [];
            const bl = blocksOn(d);
            const isToday = d === today, isSel = d === selected, out = !inMonth(d);
            return (
              <Link key={d} href={href(month, d)} aria-label={`${longDay(d)}: ${list.length} job${list.length === 1 ? "" : "s"}`} aria-current={isSel ? "date" : undefined}
                className={`group relative min-h-16 border-slate-100 p-1 transition hover:bg-sky-50/60 sm:min-h-32 sm:p-1.5 ${i % 7 !== 6 ? "border-r" : ""} ${i < days.length - 7 ? "border-b" : ""} ${out ? "bg-slate-50/70" : ""} ${isSel ? "bg-sky-50 ring-2 ring-inset ring-brand-blue/60" : ""}`}>
                <div className="flex items-center justify-between">
                  <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold sm:text-sm ${isToday ? "bg-brand-blue text-white" : out ? "text-slate-400" : "text-slate-800"}`}>{Number(d.slice(8))}</span>
                  {bl.length > 0 && <Wrench aria-label={`${bl.length} block${bl.length === 1 ? "" : "s"}`} className="h-3 w-3 text-slate-400" />}
                </div>
                {/* phone: dots */}
                <div className="mt-1 flex flex-wrap justify-center gap-0.5 sm:hidden">
                  {list.slice(0, 4).map((j) => <span key={j.id} className={`h-1.5 w-1.5 rounded-full ${dotTone[j.status] ?? "bg-slate-400"}`} />)}
                  {list.length > 4 && <span className="text-[9px] leading-none text-slate-500">+{list.length - 4}</span>}
                </div>
                {/* computer: chips */}
                <ul className="mt-1 hidden space-y-1 sm:block">
                  {list.slice(0, 3).map((j) => (
                    <li key={j.id} className={`truncate rounded border-l-[3px] px-1.5 py-0.5 text-[11px] leading-tight ${chipTone[j.status] ?? chipTone.completed} ${out ? "opacity-60" : ""}`}>
                      <span className="font-semibold">{j.start_time?.replace(":00", "") ?? "TBC"}</span> {j.name}
                    </li>
                  ))}
                  {list.length > 3 && <li className="px-1 text-[11px] font-medium text-slate-500">+{list.length - 3} more</li>}
                </ul>
              </Link>
            );
          })}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        {(["request", "needs_review", "quoted", "held", "confirmed"] as const).map((s) => (
          <span key={s} className="flex items-center gap-1.5"><span className={`h-2 w-2 rounded-full ${dotTone[s]}`} />{s === "held" ? "Awaiting deposit" : s === "needs_review" ? "Needs review" : s === "request" ? "New request" : s[0].toUpperCase() + s.slice(1)}</span>
        ))}
        <span className="flex items-center gap-1.5"><Wrench aria-hidden className="h-3 w-3" />Truck or staff blocked</span>
      </div>

      <Card className="mt-6" title={`${longDay(selected)}${selected === today ? " (today)" : ""}`} pad={false}
        actions={<Link href={`/admin/calendar?week=${mondayOf(selected)}`} className="text-sm font-medium text-brand-blue hover:underline">Open week</Link>}>
        {selJobs.length === 0 && selBlocks.length === 0 ? (
          <EmptyState icon={CalendarX2} title="Nothing booked">This day is free.</EmptyState>
        ) : (
          <ul className="divide-y divide-slate-100">
            {selJobs.map((j) => (
              <li key={j.id}>
                <Link href={`/admin/bookings/${j.reference}`} className="flex items-center gap-4 px-4 py-3 hover:bg-slate-50 sm:px-5">
                  <span className="w-16 shrink-0 text-sm font-bold text-slate-900">{j.start_time ?? "TBC"}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">{j.name}{j.is_test && <TestBadge />}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-2"><ServiceBadge service={j.service} /><span className="font-mono text-xs text-slate-500">{j.reference}</span></span>
                  </span>
                  <StatusBadge status={j.status} />
                </Link>
              </li>
            ))}
            {selBlocks.map((b, i) => (
              <li key={`b${i}`} className="flex items-center gap-3 px-4 py-3 text-sm text-slate-600 sm:px-5"><Wrench aria-hidden className="h-4 w-4" />{b.label}</li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
