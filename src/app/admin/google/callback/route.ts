import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import {
  CALENDAR_ACCOUNT, MAIL_SCOPE, calendarExists, createJobsCalendar, emailFromIdToken, exchangeCode, getLink, hasGoogleConfig, revokeToken, saveLink, syncAll,
} from "@/lib/google/calendar";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Google sends the office back here after sign-in. Saves the connection and fills the calendar. */
export async function GET(request: NextRequest) {
  const me = await requireOffice();
  const page = (code: string) => {
    const res = NextResponse.redirect(new URL(`/admin/calendar/google?g=${code}`, request.url));
    res.cookies.set("sam_gcal_state", "", { path: "/admin/google", maxAge: 0 });
    return res;
  };
  if (!["owner", "admin"].includes(me.role)) return page("role");
  if (!hasGoogleConfig()) return page("setup");

  const sp = request.nextUrl.searchParams;
  const state = request.cookies.get("sam_gcal_state")?.value ?? "";
  if (!state || !same(state, sp.get("state") ?? "")) return page("expired");
  if (sp.get("error")) return page("cancelled");
  const code = sp.get("code");
  if (!code) return page("failed");

  const t = await exchangeCode(code, new URL("/admin/google/callback", request.url).toString());
  const email = emailFromIdToken(t.id_token);
  if (!t.access_token || !t.refresh_token) return page("failed");
  if (email !== CALENDAR_ACCOUNT) {
    await revokeToken(t.refresh_token);
    return page("account");
  }
  if (!t.scope?.includes("calendar.app.created")) {
    await revokeToken(t.refresh_token);
    return page("scope");
  }

  try {
    // Reuse the jobs calendar from an earlier connection when it still exists, so the team's subscriptions keep working.
    const previous = await getLink();
    const calendarId = previous && previous.account_email === email && (await calendarExists(t.access_token, previous.calendar_id))
      ? previous.calendar_id
      : await createJobsCalendar(t.access_token);
    // No revoking the old token here: Google revokes the whole grant, which would cut off the new token too.
    await saveLink({ account_email: email, calendar_id: calendarId, refresh_token: t.refresh_token, connected_by: me.userId, connected_by_name: me.name, can_send_mail: t.scope.split(" ").includes(MAIL_SCOPE) });
  } catch (e) {
    console.error("Google Calendar connect failed", (e as Error).message);
    return page("failed");
  }
  const r = await syncAll();
  return page(r.ok ? "connected" : "partial");
}
