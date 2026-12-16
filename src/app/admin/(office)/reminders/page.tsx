import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { BellRing } from "lucide-react";
import { ReminderCard } from "@/components/admin/ReminderCard";
import { Card, EmptyState, PageHeader, PageSkeleton } from "@/components/admin/ui";
import { requireOffice } from "@/lib/admin/auth";
import { todayNZ } from "@/lib/dates";
import { emailReady } from "@/lib/email";
import { getSite } from "@/lib/getSite";
import { REMINDER_DAYS, reminderNote } from "@/lib/xero/reminder";
import { daysLate, loadWaiting } from "@/lib/xero/reminders";

export const metadata: Metadata = { title: "Payment reminders", robots: { index: false } };
const NOTICES: Record<string, string> = { sent: "Reminder sent to the customer.", skipped: "Skipped. Nothing was sent." };

async function Content({ searchParams }: { searchParams: Promise<{ x?: string }> }) {
  await connection();
  await requireOffice();
  const [sp, waiting, site, emailOn] = await Promise.all([searchParams, loadWaiting(), getSite(), emailReady()]);
  const today = todayNZ();
  return (
    <div className="space-y-5">
      {sp.x && NOTICES[sp.x] && <p role="status" className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{NOTICES[sp.x]}</p>}
      {waiting.length === 0 ? <Card><EmptyState icon={BellRing} title="No reminders waiting">We&apos;ll email you when one needs your OK.</EmptyState></Card>
        : waiting.map(({ id, stage, booking: b, invoice: i }) => (
          <ReminderCard key={id} id={id} name={b.name} email={b.email} facts={b.facts} isTest={b.isTest} phone={site.phone} emailOn={emailOn} late={daysLate(i.due_date, today)} note={reminderNote(stage)}
            invoice={{ leftCents: i.amount_cents - i.paid_cents, paidCents: i.paid_cents, dueDate: i.due_date, number: i.invoice_number, url: i.online_url }} />
        ))}
      <p className="text-sm text-slate-600">Reminders are prepared {REMINDER_DAYS.join(", ").replace(/, (\d+)$/, " and $1")} days after a balance invoice is due. They are never sent without your approval.</p>
    </div>
  );
}

export default function RemindersPage({ searchParams }: { searchParams: Promise<{ x?: string }> }) {
  return (<>
    <PageHeader title="Payment reminders" subtitle="Check each one before it goes to the customer" back={{ href: "/admin/more", label: "More" }} />
    <Suspense fallback={<PageSkeleton />}><Content searchParams={searchParams} /></Suspense>
  </>);
}
