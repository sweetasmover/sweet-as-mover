import "server-only";
import { after } from "next/server";
import { adminClient, hasServiceKey } from "@/lib/supabase/admin";
import { todayNZ } from "@/lib/dates";
import { CALENDAR_STATUSES, bookingToEvent, eventIdFor, type CalendarBooking, type GoogleEvent } from "./bookingEvent";

/**
 * Posts confirmed bookings to a "Sweet as Mover jobs" calendar in the company Google account.
 * The office connects it once (Google sign-in as the company account); the site then keeps one event per booking
 * up to date. It can only see and change calendars it created itself, never the account's other calendars.
 */

const CLIENT_ID = (process.env.GOOGLE_CLIENT_ID ?? "").trim();
const CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET ?? "").trim();
/** The only Google account allowed to hold the jobs calendar. */
export const CALENDAR_ACCOUNT = (process.env.GOOGLE_CALENDAR_ACCOUNT || "info@sweetasmover.co.nz").trim().toLowerCase();
export const CALENDAR_NAME = "Sweet as Mover jobs";
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://sweet-as-mover.vercel.app";
/** Lets the website send email as the company account. It gives no access to read the inbox. */
export const MAIL_SCOPE = "https://www.googleapis.com/auth/gmail.send";
const SCOPES = ["openid", "email", "https://www.googleapis.com/auth/calendar.app.created", MAIL_SCOPE];
const API = "https://www.googleapis.com/calendar/v3";

export const hasGoogleConfig = () => Boolean(CLIENT_ID && CLIENT_SECRET && hasServiceKey());

export type CalendarLink = {
  account_email: string;
  calendar_id: string;
  refresh_token: string;
  connected_by_name: string | null;
  connected_at: string;
  last_sync_at: string | null;
  last_error: string | null;
  can_send_mail: boolean;
};

// ---- Sign-in (OAuth) ------------------------------------------------------

export function authUrl(redirectUri: string, state: string): string {
  const q = new URLSearchParams({
    client_id: CLIENT_ID, redirect_uri: redirectUri, response_type: "code", scope: SCOPES.join(" "),
    access_type: "offline", prompt: "consent", include_granted_scopes: "false", login_hint: CALENDAR_ACCOUNT, state,
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

type TokenResponse = { access_token?: string; refresh_token?: string; id_token?: string; scope?: string; error?: string; error_description?: string };

async function tokenRequest(params: Record<string, string>): Promise<TokenResponse> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: CLIENT_ID, client_secret: CLIENT_SECRET, ...params }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  return (await res.json().catch(() => ({ error: `http_${res.status}` }))) as TokenResponse;
}

export const exchangeCode = (code: string, redirectUri: string) =>
  tokenRequest({ grant_type: "authorization_code", code, redirect_uri: redirectUri });

/** The id_token comes straight from Google's token endpoint over HTTPS, so its payload can be read as is. */
export function emailFromIdToken(idToken?: string): string | null {
  try {
    const payload = JSON.parse(Buffer.from(idToken!.split(".")[1], "base64url").toString("utf8"));
    return payload.email_verified === false ? null : String(payload.email ?? "").toLowerCase() || null;
  } catch {
    return null;
  }
}

export async function revokeToken(token: string) {
  await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, { method: "POST", cache: "no-store" }).catch(() => {});
}

// ---- Calendar API ---------------------------------------------------------

class GoogleError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

async function gcal<T>(token: string, method: string, path: string, body?: unknown): Promise<T | null> {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new GoogleError(res.status, data?.error?.message ?? `Google Calendar error ${res.status}`);
  return data as T;
}

export async function createJobsCalendar(token: string): Promise<string> {
  const cal = await gcal<{ id: string }>(token, "POST", "/calendars", {
    summary: CALENDAR_NAME, timeZone: "Pacific/Auckland",
    description: "Confirmed Sweet as Mover bookings. Kept up to date automatically by SAM Office: change bookings in the dashboard, not here.",
  });
  return cal!.id;
}

/** Does the stored calendar still exist (it may have been deleted in Google Calendar)? */
export async function calendarExists(token: string, calendarId: string): Promise<boolean> {
  try {
    await gcal(token, "GET", `/calendars/${encodeURIComponent(calendarId)}`);
    return true;
  } catch (e) {
    if (e instanceof GoogleError && (e.status === 404 || e.status === 410)) return false;
    throw e;
  }
}

// ---- Stored connection ----------------------------------------------------

export async function getLink(): Promise<CalendarLink | null> {
  if (!hasServiceKey()) return null;
  const { data } = await adminClient().from("google_calendar_link").select("*").eq("id", 1).maybeSingle();
  return (data as CalendarLink | null) ?? null;
}

export async function saveLink(link: Omit<CalendarLink, "last_sync_at" | "last_error" | "connected_at"> & { connected_by: string }) {
  const { error } = await adminClient().from("google_calendar_link").upsert({
    id: 1, ...link, connected_at: new Date().toISOString(), last_sync_at: null, last_error: null,
  });
  if (error) throw new Error("Couldn't save the Google Calendar connection");
}

export async function deleteLink() {
  await adminClient().from("google_calendar_link").delete().eq("id", 1);
}

async function recordResult(error: string | null) {
  await adminClient().from("google_calendar_link").update({ last_sync_at: new Date().toISOString(), last_error: error }).eq("id", 1);
}

/** A fresh access token for the stored connection, or null when it is missing or Google has revoked it. */
export async function accessFor(link: CalendarLink): Promise<string | null> {
  const t = await tokenRequest({ grant_type: "refresh_token", refresh_token: link.refresh_token });
  if (t.access_token) return t.access_token;
  await recordResult(t.error === "invalid_grant"
    ? "Google sign-in has expired or was removed. Connect Google Calendar again."
    : `Couldn't reach Google (${t.error ?? "unknown error"}).`);
  return null;
}

// ---- Booking sync ---------------------------------------------------------

const BOOKING_COLUMNS = "id, reference, service, status, is_test, move_date, start_time, date_flexible, details, volume_m3, notes, high_value_items, " +
  "customers(full_name, phone), booking_stops(position, kind, address, stairs, lift, parking, flags), reservations(during, kind, released_at, vehicles(name), staff(full_name))";

type Row = Omit<CalendarBooking, "customer" | "stops" | "jobs"> & {
  customers: CalendarBooking["customer"];
  booking_stops: CalendarBooking["stops"] | null;
  reservations: { during: string; kind: string; released_at: string | null; vehicles: { name: string } | null; staff: { full_name: string } | null }[] | null;
};

function toCalendarBooking(r: Row): CalendarBooking {
  return {
    ...r,
    customer: r.customers,
    stops: r.booking_stops ?? [],
    jobs: (r.reservations ?? []).filter((x) => x.kind === "job" && !x.released_at)
      .map((x) => ({ during: x.during, vehicle: x.vehicles?.name ?? null, staff: x.staff?.full_name ?? null })),
  };
}

async function upsertEvent(token: string, calendarId: string, ev: GoogleEvent) {
  const cal = encodeURIComponent(calendarId);
  try {
    // PUT also brings back an event that was deleted earlier (e.g. cancelled, then confirmed again).
    await gcal(token, "PUT", `/calendars/${cal}/events/${ev.id}?sendUpdates=none`, ev);
  } catch (e) {
    if (!(e instanceof GoogleError && e.status === 404)) throw e;
    await gcal(token, "POST", `/calendars/${cal}/events?sendUpdates=none`, ev);
  }
}

async function removeEvent(token: string, calendarId: string, eventId: string) {
  try {
    await gcal(token, "DELETE", `/calendars/${encodeURIComponent(calendarId)}/events/${eventId}?sendUpdates=none`);
  } catch (e) {
    if (!(e instanceof GoogleError && (e.status === 404 || e.status === 410))) throw e;
  }
}

/** Bring one booking's event in line with the booking: add/update it when confirmed, remove it otherwise. */
export async function syncBooking(bookingId: string): Promise<void> {
  if (!hasGoogleConfig()) return;
  const link = await getLink();
  if (!link) return;
  const token = await accessFor(link);
  if (!token) return;
  try {
    const { data } = await adminClient().from("bookings").select(BOOKING_COLUMNS).eq("id", bookingId).maybeSingle();
    const ev = data ? bookingToEvent(toCalendarBooking(data as unknown as Row), SITE_URL) : null;
    if (ev) await upsertEvent(token, link.calendar_id, ev);
    else await removeEvent(token, link.calendar_id, eventIdFor(bookingId));
    await recordResult(null);
  } catch (e) {
    console.error("Google Calendar sync failed", (e as Error).message);
    await recordResult(`Last update didn't reach Google: ${(e as Error).message}`);
  }
}

/** Update the calendar after the response is sent, so office actions never wait on Google. */
export function scheduleCalendarSync(bookingId: string) {
  if (!hasGoogleConfig()) return;
  after(() => syncBooking(bookingId).catch((e) => console.error("Google Calendar sync failed", (e as Error).message)));
}

const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/**
 * Full check: every confirmed booking from 60 days ago onwards is added or updated, and any booking event
 * whose booking is no longer confirmed (or no longer exists) is removed. Used by "Sync now" and the daily check.
 */
export async function syncAll(): Promise<{ ok: boolean; added: number; removed: number; message?: string }> {
  if (!hasGoogleConfig()) return { ok: false, added: 0, removed: 0, message: "Google Calendar isn't set up on the server yet." };
  const link = await getLink();
  if (!link) return { ok: false, added: 0, removed: 0, message: "Google Calendar isn't connected." };
  const token = await accessFor(link);
  if (!token) return { ok: false, added: 0, removed: 0, message: "Google sign-in has expired. Connect Google Calendar again." };

  const from = addDays(todayNZ(), -60);
  try {
    const { data, error } = await adminClient().from("bookings").select(BOOKING_COLUMNS)
      .in("status", [...CALENDAR_STATUSES]).gte("move_date", from).order("move_date").limit(2000);
    if (error) throw new Error("Couldn't load bookings");
    const events = (data as unknown as Row[]).map((r) => bookingToEvent(toCalendarBooking(r), SITE_URL)).filter((e): e is GoogleEvent => !!e);
    const wanted = new Set(events.map((e) => e.id));

    // Existing booking events in the same window.
    const existing: string[] = [];
    let pageToken: string | undefined;
    do {
      const q = new URLSearchParams({ timeMin: `${addDays(from, -1)}T00:00:00Z`, maxResults: "2500", fields: "items(id),nextPageToken", ...(pageToken ? { pageToken } : {}) });
      const page = await gcal<{ items?: { id: string }[]; nextPageToken?: string }>(token, "GET", `/calendars/${encodeURIComponent(link.calendar_id)}/events?${q}`);
      existing.push(...(page?.items ?? []).map((i) => i.id));
      pageToken = page?.nextPageToken;
    } while (pageToken);
    const stale = existing.filter((id) => id.startsWith("sam") && !wanted.has(id));

    const jobs = [...events.map((ev) => () => upsertEvent(token, link.calendar_id, ev)), ...stale.map((id) => () => removeEvent(token, link.calendar_id, id))];
    for (let i = 0; i < jobs.length; i += 4) await Promise.all(jobs.slice(i, i + 4).map((run) => run()));

    await recordResult(null);
    return { ok: true, added: events.length, removed: stale.length };
  } catch (e) {
    const message = `Sync didn't finish: ${(e as Error).message}`;
    await recordResult(message);
    return { ok: false, added: 0, removed: 0, message };
  }
}
