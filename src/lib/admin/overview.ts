// Pure helpers that turn booking rows into the dashboard Overview. No database access here.
import { to24h } from "./nzTime";

export type OvBooking = {
  id: string; reference: string; service: string; status: string; is_test: boolean;
  move_date: string | null; start_time: string | null; created_at: string; hold_expires_at: string | null;
  customers: { full_name: string; phone: string | null } | null;
  quote_versions: { version: number; total_cents: number | null; kind: string }[];
  booking_stops: { position: number; kind: string; address: string }[];
};
export type OvReservation = { booking_id: string | null; kind: string; vehicles: { name: string } | null; staff: { full_name: string } | null };

export const SCHEDULED = ["held", "confirmed", "in_progress"];
export const OPEN = ["request", "needs_review", "quoted", "held", "confirmed", "in_progress"];

export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const mondayOf = (iso: string) => addDays(iso, -((new Date(`${iso}T12:00:00Z`).getUTCDay() + 6) % 7));
export const latestQuote = (b: Pick<OvBooking, "quote_versions">) => [...b.quote_versions].sort((x, y) => y.version - x.version)[0];
export const firstStop = (b: Pick<OvBooking, "booking_stops">) => [...b.booking_stops].sort((x, y) => x.position - y.position)[0];
export const lastStop = (b: Pick<OvBooking, "booking_stops">) => [...b.booking_stops].sort((x, y) => y.position - x.position)[0];
export const startMinutes = (t: string | null) => { const [h, m] = to24h(t ?? "").split(":").map(Number); return h * 60 + m; };

export type Attention = { booking: OvBooking; reason: string; tone: "red" | "amber" | "blue" };

export function buildOverview(bookings: OvBooking[], reservations: OvReservation[], today: string, now = new Date()) {
  const crew = new Map<string, string[]>();
  for (const r of reservations) {
    if (!r.booking_id || r.kind !== "job") continue;
    const name = r.vehicles?.name ?? r.staff?.full_name;
    if (name) crew.set(r.booking_id, [...(crew.get(r.booking_id) ?? []), name]);
  }
  const weekStart = mondayOf(today);
  const weekEnd = addDays(weekStart, 7);
  const in7 = addDays(today, 7);
  const in30 = addDays(today, 30);
  const active = bookings.filter((b) => OPEN.includes(b.status));
  const scheduled = bookings.filter((b) => SCHEDULED.includes(b.status));

  const stats = {
    newRequests: bookings.filter((b) => b.status === "request" || b.status === "needs_review").length,
    awaitingDeposit: bookings.filter((b) => b.status === "held").length,
    jobsThisWeek: scheduled.filter((b) => b.move_date && b.move_date >= weekStart && b.move_date < weekEnd).length,
    bookedValue30: scheduled
      .filter((b) => b.move_date && b.move_date >= today && b.move_date < in30)
      .reduce((sum, b) => sum + (latestQuote(b)?.total_cents ?? 0), 0),
  };

  const todayJobs = active
    .filter((b) => b.move_date === today)
    .sort((a, b) => startMinutes(a.start_time) - startMinutes(b.start_time))
    .map((b) => ({ booking: b, crew: crew.get(b.id) ?? [] }));

  const attention: Attention[] = [];
  for (const b of bookings) {
    if (b.status === "request") attention.push({ booking: b, reason: "New request, reply to the customer", tone: "blue" });
    else if (b.status === "needs_review") attention.push({ booking: b, reason: "Price needs checking before it's confirmed", tone: "amber" });
    else if (SCHEDULED.includes(b.status) && b.move_date && b.move_date >= today && b.move_date < in7 && !crew.has(b.id))
      attention.push({ booking: b, reason: "Coming up soon with no crew or truck assigned", tone: "red" });
    if (b.status === "held" && b.hold_expires_at && new Date(b.hold_expires_at).getTime() - now.getTime() < 48 * 3600e3)
      attention.push({ booking: b, reason: "Deposit hold ends within 48 hours", tone: "red" });
  }
  const rank = { red: 0, amber: 1, blue: 2 };
  attention.sort((a, b) => rank[a.tone] - rank[b.tone] || a.booking.created_at.localeCompare(b.booking.created_at));

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i);
    const jobs = active.filter((b) => b.move_date === d);
    return { date: d, jobs: jobs.length, confirmed: jobs.filter((b) => SCHEDULED.includes(b.status)).length };
  });

  const recent = [...bookings].sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 6);
  return { stats, todayJobs, attention, week, recent };
}

/** "Today", "Tomorrow", "Mon 15 Feb" */
export function relativeDay(iso: string | null, today: string): string {
  if (!iso) return "No date";
  if (iso === today) return "Today";
  if (iso === addDays(today, 1)) return "Tomorrow";
  if (iso === addDays(today, -1)) return "Yesterday";
  return new Intl.DateTimeFormat("en-NZ", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T12:00:00Z`)).replace(",", "");
}

/** "3 h ago", "2 days ago" */
export function ago(iso: string, now = new Date()): string {
  const mins = Math.max(0, Math.round((now.getTime() - new Date(iso).getTime()) / 60000));
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}
