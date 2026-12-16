"use client";
import Link from "next/link";
import { useActionState, useState } from "react";
import { decideReminder, type ReminderState } from "@/app/admin/(office)/reminders/actions";
import { Card, TestBadge, btn, field } from "@/components/admin/ui";
import { balanceReminder } from "@/lib/bookingEmails";
import { formatNZD } from "@/lib/settings";
import type { InvoiceFacts } from "@/lib/xero/invoice";

type Props = {
  id: string; name: string; email: string; facts: InvoiceFacts; isTest: boolean; phone: string; emailOn: boolean; late: number; note: string;
  invoice: { leftCents: number; paidCents: number; dueDate: string; number: string | null; url: string | null };
};
/** One reminder: the office reads exactly what the customer would get, then sends or skips it. */
export function ReminderCard(p: Props) {
  const [state, action, pending] = useActionState<ReminderState, FormData>(decideReminder, {});
  const [note, setNote] = useState(p.note);
  const mail = balanceReminder(p.name, p.facts, { ...p.invoice, note }, { phone: p.phone });
  return (
    <Card>
      <form action={action} className="space-y-3 text-sm text-slate-700">
        <input type="hidden" name="id" value={p.id} /><input type="hidden" name="shown" value={p.invoice.leftCents} />
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-base font-semibold text-slate-900">{p.name} {p.isTest && <TestBadge />}</p>
          <p className="text-base font-bold text-slate-900">{formatNZD(p.invoice.leftCents)}</p>
        </div>
        <p><span className="font-semibold text-red-700">{p.late} day{p.late === 1 ? "" : "s"} late</span> · {p.invoice.number ?? "Invoice"} · <Link href={`/admin/bookings/${p.facts.reference}`} className="font-semibold text-brand-blue underline">Open booking</Link></p>
        <p className="rounded-lg bg-amber-50 p-2 text-amber-900">Check your bank first. A payment only shows here once it&apos;s matched in Xero.</p>
        <label className="block font-medium">Message<textarea name="note" rows={3} maxLength={600} value={note} onChange={(e) => setNote(e.target.value)} className={`${field} mt-1`} /></label>
        <div><p><span className="font-semibold">To:</span> {p.email || "no email address"}</p><p><span className="font-semibold">Subject:</span> {mail.subject}</p></div>
        <iframe title={`Reminder to ${p.name}`} sandbox="" srcDoc={mail.html} className="h-[420px] w-full rounded border border-slate-200" />
        {state.error && <p role="alert" className="rounded-lg bg-red-50 p-2 font-medium text-red-700">{state.error}</p>}
        {!p.emailOn && <p className="font-medium text-amber-800">Email sending is off, so this can&apos;t be sent.</p>}
        <div className="grid grid-cols-2 gap-2">
          <button name="do" value="skip" disabled={pending} className={btn.secondary}>Don&apos;t send</button>
          <button name="do" value="send" disabled={pending || !p.emailOn || !p.email} className={`${btn.accent} disabled:opacity-60`}>{pending ? "Working…" : "Approve and send"}</button>
        </div>
      </form>
    </Card>
  );
}
