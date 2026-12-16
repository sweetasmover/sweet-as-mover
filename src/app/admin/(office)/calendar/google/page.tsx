import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AlertTriangle, CalendarCheck, CheckCircle2, RefreshCw, Smartphone, Unlink } from "lucide-react";
import { requireOffice } from "@/lib/admin/auth";
import { CALENDAR_ACCOUNT, CALENDAR_NAME, getLink, hasGoogleConfig } from "@/lib/google/calendar";
import { Card, PageHeader, PageSkeleton, btn } from "@/components/admin/ui";
import { disconnect, syncNow } from "./actions";

export const metadata: Metadata = { title: "Google Calendar", robots: { index: false } };

type SP = { g?: string; n?: string; r?: string };

const NOTICES: Record<string, { tone: "ok" | "warn"; text: (sp: SP) => string }> = {
  connected: { tone: "ok", text: () => "Google Calendar connected. Confirmed bookings are now on the calendar." },
  partial: { tone: "warn", text: () => "Connected, but the first fill didn't finish. Press Sync now to try again." },
  synced: { tone: "ok", text: (sp) => `Calendar checked: ${sp.n ?? 0} confirmed booking${sp.n === "1" ? "" : "s"} up to date${Number(sp.r) > 0 ? `, ${sp.r} old event${sp.r === "1" ? "" : "s"} removed` : ""}.` },
  syncfail: { tone: "warn", text: () => "The sync didn't finish. The reason is shown below." },
  disconnected: { tone: "ok", text: () => "Disconnected. Bookings are no longer sent to Google. The calendar stays in Google until you delete it there." },
  account: { tone: "warn", text: () => `That wasn't the company account. Sign in to Google as ${CALENDAR_ACCOUNT}.` },
  scope: { tone: "warn", text: () => "Google didn't give calendar access. Connect again and tick the calendar permission." },
  cancelled: { tone: "warn", text: () => "Google sign-in was cancelled." },
  expired: { tone: "warn", text: () => "That sign-in took too long or was opened in another browser. Try again." },
  failed: { tone: "warn", text: () => "Couldn't connect to Google. Try again in a minute." },
  setup: { tone: "warn", text: () => "Google Calendar isn't set up on the server yet (see below)." },
  role: { tone: "warn", text: () => "Only the owner or an admin can connect or disconnect Google Calendar." },
};

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

async function GoogleCalendar({ searchParams }: { searchParams: Promise<SP> }) {
  await connection();
  const [me, link, sp] = await Promise.all([requireOffice(), getLink(), searchParams]);
  const canManage = ["owner", "admin"].includes(me.role);
  const configured = hasGoogleConfig();
  const notice = sp.g ? NOTICES[sp.g] : undefined;

  return (
    <div className="space-y-5">
      {notice && (
        <p role="status" className={`flex items-start gap-2 rounded-lg px-4 py-3 text-sm ${notice.tone === "ok" ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>
          {notice.tone === "ok" ? <CheckCircle2 aria-hidden className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />}
          {notice.text(sp)}
        </p>
      )}

      <Card title="Connection" icon={CalendarCheck}>
        {!configured ? (
          <div className="space-y-2 text-sm text-slate-700">
            <p className="font-semibold text-slate-900">Setup needed on the server</p>
            <p>The website needs a Google sign-in key before it can post to Google Calendar. Whoever looks after the website adds these in Vercel (Settings, Environment Variables), then redeploys:</p>
            <ul className="list-disc space-y-0.5 pl-5 font-mono text-xs">
              <li>GOOGLE_CLIENT_ID</li><li>GOOGLE_CLIENT_SECRET</li><li>CRON_SECRET (for the daily check)</li>
            </ul>
          </div>
        ) : !link ? (
          <div className="space-y-3 text-sm text-slate-700">
            <p>Not connected. Connecting creates a <strong>{CALENDAR_NAME}</strong> calendar in <strong>{CALENDAR_ACCOUNT}</strong> and keeps it filled with confirmed bookings.</p>
            {canManage
              ? <a href="/admin/google/connect" className={btn.primary}><CalendarCheck aria-hidden className="h-4 w-4" />Connect Google Calendar</a>
              : <p className="text-slate-500">Ask the owner or an admin to connect it.</p>}
            <p className="text-xs text-slate-500">You&apos;ll sign in to Google as {CALENDAR_ACCOUNT}. The website can only change the calendar it creates and send email as this account. It can never read your inbox or see your other calendars.</p>
          </div>
        ) : (
          <div className="space-y-4 text-sm text-slate-700">
            <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
              <div><dt className="text-xs text-slate-500">Google account</dt><dd className="font-medium text-slate-900">{link.account_email}</dd></div>
              <div><dt className="text-xs text-slate-500">Calendar</dt><dd className="font-medium text-slate-900">{CALENDAR_NAME}</dd></div>
              <div><dt className="text-xs text-slate-500">Connected</dt><dd>{when(link.connected_at)}{link.connected_by_name ? ` by ${link.connected_by_name}` : ""}</dd></div>
              <div><dt className="text-xs text-slate-500">Last update sent</dt><dd>{link.last_sync_at ? when(link.last_sync_at) : "Not yet"}</dd></div>
              <div><dt className="text-xs text-slate-500">Booking and enquiry emails</dt><dd>{link.can_send_mail ? "On" : "Off: press Reconnect and allow sending email"}</dd></div>
            </dl>
            {link.last_error && (
              <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-amber-900"><AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />{link.last_error}</p>
            )}
            <div className="flex flex-wrap gap-2">
              <form action={syncNow}><button className={btn.secondary}><RefreshCw aria-hidden className="h-4 w-4" />Sync now</button></form>
              {canManage && <a href="/admin/google/connect" className={btn.secondary}>Reconnect</a>}
              {canManage && <form action={disconnect}><button className={btn.danger}><Unlink aria-hidden className="h-4 w-4" />Disconnect</button></form>}
            </div>
          </div>
        )}
      </Card>

      <Card title="What goes on the calendar">
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
          <li>Only <strong>confirmed</strong> bookings. Requests, quotes and bookings awaiting a deposit stay off.</li>
          <li>Each event shows the customer, phone, addresses, crew and truck, and a link back to the booking.</li>
          <li>Changes made here update the event within seconds. Cancelled bookings are removed.</li>
          <li>In-progress and completed jobs stay on the calendar (blue and grey) as a record.</li>
          <li>Everything is checked again once a day, and whenever someone presses Sync now.</li>
          <li>Make changes in SAM Office, not in Google: edits made in Google are overwritten.</li>
        </ul>
      </Card>

      <Card title="Add it to your team's phones" icon={Smartphone}>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
          <li>On a computer, open <a className="font-medium text-brand-blue underline" href="https://calendar.google.com/calendar/r/settings" target="_blank" rel="noreferrer">Google Calendar settings</a> signed in as {CALENDAR_ACCOUNT}.</li>
          <li>Under <em>Settings for my calendars</em>, choose <strong>{CALENDAR_NAME}</strong>, then <em>Share with specific people or groups</em>.</li>
          <li>Add each team member&apos;s Google email with <strong>See all event details</strong>. Crews only need to see jobs, not change them.</li>
          <li>Each person opens the invite email and taps <em>Add this calendar</em>.</li>
          <li>On the phone, open the Google Calendar app, tap the menu, and make sure <strong>{CALENDAR_NAME}</strong> is ticked.</li>
        </ol>
        <p className="mt-3 text-xs text-slate-500">To remove someone&apos;s access, take them off the share list in the same place. Customer phone numbers and addresses are on the events, so only share with your team.</p>
      </Card>
    </div>
  );
}

export default function GoogleCalendarPage({ searchParams }: PageProps<"/admin/calendar/google">) {
  return (
    <>
      <PageHeader title="Google Calendar" subtitle="Confirmed bookings on your team's phones" back={{ href: "/admin/calendar", label: "Calendar" }} />
      <Suspense fallback={<PageSkeleton />}><GoogleCalendar searchParams={searchParams as Promise<SP>} /></Suspense>
    </>
  );
}
