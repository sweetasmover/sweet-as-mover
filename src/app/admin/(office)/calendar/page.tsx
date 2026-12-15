import Link from "next/link";
import { PageSkeleton } from "@/components/admin/ui";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { todayNZ } from "@/lib/dates";
import { nzClock, nzDateOf, nzLocalToIso, parseRange } from "@/lib/admin/nzTime";
import { serviceLabels } from "@/lib/admin/labels";
import { MonthView, PeriodNav, ViewSwitch, monthGrid, monthOf, type CalJob } from "@/components/admin/MonthView";
import { PageHeader, statusShort } from "@/components/admin/ui";

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
const mondayOf = (iso: string) => {
  const dow = new Date(`${iso}T12:00:00Z`).getUTCDay();
  return addDays(iso, -((dow + 6) % 7));
};
const dayLabel = (iso: string) =>
  new Intl.DateTimeFormat("en-NZ", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`));

type Res = { id: string; kind: string; during: string; booking_id: string | null; vehicles: { name: string } | null; staff: { full_name: string } | null; bookings: { reference: string } | null };

type SP = { week?: string; view?: string; month?: string; day?: string };

async function Month({ month, day }: { month: string; day?: string }) {
  const today = todayNZ();
  const grid = monthGrid(month);
  const from = grid[0], to = addDays(grid[grid.length - 1], 1);
  const sb = await userClient();
  const [, { data: bookings }, { data: res }] = await Promise.all([
    requireOffice(),
    sb.from("bookings").select("id, reference, service, status, start_time, move_date, is_test, customers(full_name)")
      .gte("move_date", from).lt("move_date", to).not("status", "in", "(cancelled,expired)"),
    sb.from("reservations").select("kind, during, vehicles(name), staff(full_name)")
      .is("released_at", null).neq("kind", "job").overlaps("during", `[${nzLocalToIso(`${from}T00:00`)},${nzLocalToIso(`${to}T00:00`)})`),
  ]);
  const jobs: CalJob[] = (bookings ?? []).map((b) => ({
    id: b.id, reference: b.reference, status: b.status, service: b.service, start_time: b.start_time, move_date: b.move_date as string, is_test: b.is_test,
    name: (b.customers as unknown as { full_name: string } | null)?.full_name ?? b.reference,
  }));
  const blocks = ((res ?? []) as unknown as Res[]).flatMap((r) => {
    const rng = parseRange(r.during);
    if (!rng) return [];
    const out = [];
    for (let d = nzDateOf(rng[0]); d <= nzDateOf(rng[1]) && out.length < 62; d = addDays(d, 1))
      out.push({ date: d, label: `${r.vehicles?.name ?? r.staff?.full_name}: ${r.kind} ${nzClock(rng[0])} to ${nzClock(rng[1])}` });
    return out;
  });
  const selected = day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : monthOf(today) === month ? today : `${month}-01`;
  return <MonthView month={month} today={today} selected={selected} jobs={jobs} blocks={blocks} />;
}

async function Calendar({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  if (sp.view === "month") return <Month month={/^\d{4}-\d{2}$/.test(sp.month ?? "") ? sp.month! : monthOf(todayNZ())} day={sp.day} />;
  return <Week week={sp.week} />;
}

async function Week({ week }: { week?: string }) {
  const start = mondayOf(/^\d{4}-\d{2}-\d{2}$/.test(week ?? "") ? week! : todayNZ());
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const end = addDays(start, 7);
  const sb = await userClient();
  const [, { data: bookings }, { data: res }] = await Promise.all([
    requireOffice(),
    sb.from("bookings").select("id, reference, service, status, start_time, move_date, is_test, customers(full_name)")
      .gte("move_date", start).lt("move_date", end).not("status", "in", "(cancelled,expired)").order("start_time"),
    sb.from("reservations").select("id, kind, during, booking_id, vehicles(name), staff(full_name), bookings(reference)")
      .is("released_at", null).overlaps("during", `[${nzLocalToIso(`${start}T00:00`)},${nzLocalToIso(`${end}T00:00`)})`),
  ]);
  const dateOf = new Map((bookings ?? []).map((x) => [x.id, x.move_date as string]));
  const reservations = (res ?? []) as unknown as Res[];

  const today = todayNZ();
  return (
    <>
      <PageHeader title="Calendar" subtitle={`Week of ${dayLabel(start)}`}
        actions={<><ViewSwitch view="week" week={start} month={monthOf(start)} />
          <PeriodNav label="week" prev={`/admin/calendar?week=${addDays(start, -7)}`} next={`/admin/calendar?week=${addDays(start, 7)}`} todayHref="/admin/calendar" /></>} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 xl:gap-2">
        {days.map((d) => {
          const jobs = (bookings ?? []).filter((b) => dateOf.get(b.id) === d);
          const blocks = reservations.filter((r) => {
            const rng = parseRange(r.during);
            return rng && nzDateOf(rng[0]) <= d && nzDateOf(rng[1]) >= d;
          });
          const isToday = d === today;
          return (
            <section key={d} aria-label={dayLabel(d)} className={`min-h-44 rounded-xl border bg-white shadow-sm ${isToday ? "border-brand-blue ring-1 ring-brand-blue" : "border-slate-200"} ${d < today ? "opacity-70" : ""}`}>
              <h2 className={`flex items-center justify-between rounded-t-xl border-b px-3 py-2 text-sm font-semibold ${isToday ? "border-brand-blue/20 bg-sky-50 text-brand-blue" : "border-slate-100 text-slate-700"}`}>
                {dayLabel(d)}{jobs.length > 0 && <span className="rounded-full bg-slate-100 px-1.5 text-xs text-slate-600">{jobs.length}</span>}
              </h2>
              <ul className="space-y-1.5 p-2">
                {jobs.map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/bookings/${b.reference}`} className={`block rounded-lg border-l-4 bg-slate-50 px-2 py-1.5 text-xs hover:bg-sky-50 ${accent[b.status] ?? "border-slate-300"}`}>
                      <span className="font-semibold text-slate-900">{b.start_time ?? "TBC"}</span> · {serviceLabels[b.service]}
                      <span className="block truncate font-medium text-slate-800">{(b.customers as unknown as { full_name: string } | null)?.full_name}{b.is_test ? " (test)" : ""}</span>
                      <span className="block text-slate-500">{statusShort[b.status]}</span>
                    </Link>
                  </li>
                ))}
                {blocks.map((r) => {
                  const rng = parseRange(r.during)!;
                  return (
                    <li key={r.id} className={`rounded-lg px-2 py-1.5 text-xs ${r.kind === "job" ? "bg-emerald-50 text-emerald-900" : "bg-slate-200 text-slate-700"}`}>
                      <span className="font-semibold">{r.vehicles?.name ?? r.staff?.full_name}</span>: {r.kind === "job" ? `job ${r.bookings?.reference ?? ""}` : r.kind}
                      <span className="block">{nzClock(rng[0])} to {nzClock(rng[1])}</span>
                    </li>
                  );
                })}
                {jobs.length === 0 && blocks.length === 0 && <li className="px-1 text-xs text-slate-400">Free</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

const accent: Record<string, string> = { request: "border-blue-500", needs_review: "border-amber-500", quoted: "border-violet-500", held: "border-orange-500", confirmed: "border-emerald-500", in_progress: "border-teal-500", completed: "border-slate-400" };

export default function CalendarPage({ searchParams }: PageProps<"/admin/calendar">) {
  return (
    <>
      <Suspense fallback={<PageSkeleton />}><Calendar searchParams={searchParams as Promise<SP>} /></Suspense>
      <p className="mt-6 text-sm text-slate-600">
        Confirmed bookings can also show on your phone: <Link href="/admin/calendar/google" className="font-medium text-brand-blue underline">Google Calendar</Link>
      </p>
    </>
  );
}
