// Turns a booking into a Google Calendar event. Pure (no network), so it can be tested on its own.
import { nzLocalToIso, parseRange, to24h } from "../admin/nzTime";

/** Only these statuses go on the calendar: a booking appears once confirmed and stays for the record. */
export const CALENDAR_STATUSES = ["confirmed", "in_progress", "completed"] as const;

export type CalendarBooking = {
  id: string;
  reference: string;
  service: string;
  status: string;
  is_test: boolean;
  move_date: string | null;
  start_time: string | null;
  date_flexible: boolean;
  details: Record<string, unknown> | null;
  volume_m3: number | string | null;
  notes: string | null;
  high_value_items: string | null;
  customer: { full_name: string; phone: string | null } | null;
  stops: { position: number; kind: string; address: string; stairs?: string | null; lift?: boolean | null; parking?: string | null; flags?: string[] | null }[];
  /** Active job reservations (truck and crew) with their Postgres tstzrange text. */
  jobs: { during: string; vehicle?: string | null; staff?: string | null }[];
};

export type GoogleEvent = {
  id: string;
  summary: string;
  description: string;
  location?: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  colorId: string;
  status: "confirmed";
  extendedProperties: { private: { bookingId: string; reference: string } };
};

const TZ = "Pacific/Auckland";
const SERVICE: Record<string, string> = { fixed: "Fixed move", hourly: "Hourly move", helpers: "Helpers", enquiry: "Job" };
const STATUS: Record<string, string> = { confirmed: "Confirmed", in_progress: "In progress", completed: "Completed" };
// Google Calendar event colours: 10 basil (green), 7 peacock (blue), 8 graphite (grey).
const COLOR: Record<string, string> = { confirmed: "10", in_progress: "7", completed: "8" };

/** Google event ids allow 0-9 and a-v only, so a booking's UUID (hex) maps to one fixed id. */
export const eventIdFor = (bookingId: string) => `sam${bookingId.replace(/-/g, "").toLowerCase()}`;

export const showsOnCalendar = (b: Pick<CalendarBooking, "status" | "move_date">) =>
  (CALENDAR_STATUSES as readonly string[]).includes(b.status) && !!b.move_date;

function hoursOf(details: Record<string, unknown> | null): number {
  const n = Number(details?.hoursEstimate ?? details?.hours);
  return Number.isFinite(n) && n > 0 && n <= 24 ? n : 3;
}

/** Start and end of the job: the assigned crew/truck time when there is one, otherwise the requested start plus the estimate. */
export function jobWindow(b: CalendarBooking): { start: string; end: string } {
  const ranges = b.jobs.map((j) => parseRange(j.during)).filter((r): r is [string, string] => !!r);
  if (ranges.length) {
    const start = ranges.map((r) => r[0]).sort()[0];
    const end = ranges.map((r) => r[1]).sort().at(-1)!;
    return { start, end };
  }
  const start = nzLocalToIso(`${b.move_date}T${to24h(b.start_time ?? "8:00 am")}`);
  const end = new Date(new Date(start).getTime() + hoursOf(b.details) * 3600_000).toISOString();
  return { start, end };
}

function access(s: CalendarBooking["stops"][number]): string {
  const bits = [s.stairs && s.stairs !== "none" ? `stairs: ${s.stairs}` : "", s.lift ? "lift" : "", s.parking ? `parking: ${s.parking}` : "", ...(s.flags ?? []).filter((f) => f !== "stairs")].filter(Boolean);
  return bits.length ? ` (${bits.join(", ")})` : "";
}

export function bookingToEvent(b: CalendarBooking, siteUrl: string): GoogleEvent | null {
  if (!showsOnCalendar(b)) return null;
  const name = b.customer?.full_name?.trim() || b.reference;
  const stops = [...b.stops].sort((x, y) => x.position - y.position);
  const label = (k: string) => (k === "pickup" ? "From" : k === "dropoff" ? "To" : "Address");
  const crew = [...new Set(b.jobs.map((j) => j.staff).filter(Boolean))];
  const trucks = [...new Set(b.jobs.map((j) => j.vehicle).filter(Boolean))];
  const volume = Number(b.volume_m3);

  const lines = [
    `Ref ${b.reference} · ${STATUS[b.status] ?? b.status}${b.is_test ? " · TEST booking" : ""}`,
    `Customer: ${name}${b.customer?.phone ? ` · ${b.customer.phone}` : ""}`,
    ...stops.map((s) => `${label(s.kind)}: ${s.address}${access(s)}`),
    crew.length || trucks.length ? `Crew: ${crew.join(", ") || "not assigned"} · Truck: ${trucks.join(", ") || "not assigned"}` : "Crew and truck: not assigned yet",
    Number.isFinite(volume) && volume > 0 ? `Load: about ${Math.round(volume * 10) / 10} m³` : "",
    b.date_flexible ? "Customer's date is flexible" : "",
    b.high_value_items ? `High-value items: ${b.high_value_items}` : "",
    b.notes ? `Notes: ${b.notes}` : "",
  ].filter(Boolean);
  lines.push("", `Open in SAM Office: ${siteUrl.replace(/\/$/, "")}/admin/bookings/${encodeURIComponent(b.reference)}`);

  const { start, end } = jobWindow(b);
  return {
    id: eventIdFor(b.id),
    summary: `${b.is_test ? "TEST · " : ""}${SERVICE[b.service] ?? "Job"} · ${name}`,
    description: lines.join("\n"),
    ...(stops[0]?.address ? { location: stops[0].address } : {}),
    start: { dateTime: start, timeZone: TZ },
    end: { dateTime: end, timeZone: TZ },
    colorId: COLOR[b.status] ?? "10",
    status: "confirmed",
    extendedProperties: { private: { bookingId: b.id, reference: b.reference } },
  };
}
