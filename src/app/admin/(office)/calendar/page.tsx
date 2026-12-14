import Link from "next/link";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { todayNZ } from "@/lib/dates";
import { nzClock, nzDateOf, nzLocalToIso, parseRange } from "@/lib/admin/nzTime";
import { serviceLabels, statusColors, statusLabels } from "@/lib/admin/labels";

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

async function Week({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  await requireOffice();
  const { week } = await searchParams;
  const start = mondayOf(/^\d{4}-\d{2}-\d{2}$/.test(week ?? "") ? week! : todayNZ());
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const end = addDays(start, 7);
  const sb = await userClient();
  const [{ data: bookings }, { data: res }] = await Promise.all([
    sb.from("bookings").select("id, reference, service, status, start_time, move_date, is_test, customers(full_name)")
      .gte("move_date", start).lt("move_date", end).not("status", "in", "(cancelled,expired)").order("start_time"),
    sb.from("reservations").select("id, kind, during, booking_id, vehicles(name), staff(full_name), bookings(reference)")
      .is("released_at", null).overlaps("during", `[${nzLocalToIso(`${start}T00:00`)},${nzLocalToIso(`${end}T00:00`)})`),
  ]);
  const dateOf = new Map((bookings ?? []).map((x) => [x.id, x.move_date as string]));
  const reservations = (res ?? []) as unknown as Res[];

  return (
    <>
      <div className="mb-4 flex items-center gap-3">
        <Link className="rounded-full border-2 px-3 py-1" href={`/admin/calendar?week=${addDays(start, -7)}`}>← Previous</Link>
        <Link className="rounded-full border-2 px-3 py-1" href="/admin/calendar">This week</Link>
        <Link className="rounded-full border-2 px-3 py-1" href={`/admin/calendar?week=${addDays(start, 7)}`}>Next →</Link>
        <span className="font-semibold">Week of {dayLabel(start)}</span>
      </div>
      <div className="grid gap-2 md:grid-cols-7">
        {days.map((d) => {
          const jobs = (bookings ?? []).filter((b) => dateOf.get(b.id) === d);
          const blocks = reservations.filter((r) => {
            const rng = parseRange(r.during);
            return rng && nzDateOf(rng[0]) <= d && nzDateOf(rng[1]) >= d;
          });
          return (
            <section key={d} className={`min-h-40 rounded-xl border p-2 ${d === todayNZ() ? "border-brand-blue" : ""}`} aria-label={dayLabel(d)}>
              <h2 className="text-sm font-bold">{dayLabel(d)}</h2>
              <ul className="mt-1 space-y-1">
                {jobs.map((b) => (
                  <li key={b.id}>
                    <Link href={`/admin/bookings/${b.reference}`} className={`block rounded p-1 text-xs ${statusColors[b.status]}`}>
                      {b.start_time} · {serviceLabels[b.service]}<br />{(b.customers as unknown as { full_name: string } | null)?.full_name}{b.is_test ? " (test)" : ""}
                      <span className="block opacity-75">{statusLabels[b.status]}</span>
                    </Link>
                  </li>
                ))}
                {blocks.map((r) => {
                  const rng = parseRange(r.during)!;
                  return (
                    <li key={r.id} className={`rounded p-1 text-xs ${r.kind === "job" ? "bg-sky-50" : "bg-neutral-200"}`}>
                      {r.vehicles?.name ?? r.staff?.full_name}: {r.kind === "job" ? `job ${r.bookings?.reference ?? ""}` : r.kind}
                      <span className="block">{nzClock(rng[0])} to {nzClock(rng[1])}</span>
                    </li>
                  );
                })}
                {jobs.length === 0 && blocks.length === 0 && <li className="text-xs text-neutral-500">Free</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}

export default function CalendarPage({ searchParams }: PageProps<"/admin/calendar">) {
  return (
    <>
      <h1 className="mb-4 text-3xl font-black">Calendar</h1>
      <Suspense fallback={<p>Loading…</p>}><Week searchParams={searchParams as Promise<{ week?: string }>} /></Suspense>
    </>
  );
}
