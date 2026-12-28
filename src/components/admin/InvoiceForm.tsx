"use client";
import { useActionState, useState } from "react";
import { bookingConfirmed, invoiceEmail } from "@/lib/bookingEmails";
import { formatNZDate } from "@/lib/dates";
import { amountFor, describe, dueDate, type BookingInvoice, type InvoiceFacts, type InvoiceTemplate } from "@/lib/xero/invoice";
import { confirmBooking, invoiceButton, sendInvoice, type FormState } from "@/app/admin/(office)/bookings/[ref]/invoiceActions";
import { btn, field } from "@/components/admin/ui";

type Props = {
  mode: "confirm" | "invoice"; bookingId: string; name: string; email: string; facts: InvoiceFacts; templates: InvoiceTemplate[]; suggestedId: string; why?: string;
  connected: boolean; emailOn: boolean; isTest: boolean; today: string; phone: string; used: string[];
};
const Alert = ({ text }: { text?: string }) => (text ? <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-medium text-red-700">{text}</p> : null);

/** Choose no deposit, a deposit or full payment, see exactly what the customer will get, then send. */
export function InvoiceForm(p: Props) {
  const confirm = p.mode === "confirm";
  const [state, action, pending] = useActionState<FormState, FormData>(confirm ? confirmBooking : sendInvoice, {});
  const usable = p.templates.filter((t) => !p.used.includes(t.kind));
  const start = p.connected && usable.some((t) => t.id === p.suggestedId) ? p.suggestedId : confirm ? "" : usable[0]?.id ?? "";
  const defaults = (tid: string) => {
    const t = p.templates.find((x) => x.id === tid);
    const cents = t ? amountFor(t, p.facts.totalCents, p.facts.invoicedCents, p.facts.agreed?.depositCents) : null;
    return { tid, amount: cents != null ? (cents / 100).toFixed(2) : "", due: t ? dueDate(t, p.today, p.facts.moveDate) : p.today, note: t?.email_note ?? "" };
  };
  const [s, setS] = useState(() => defaults(start));
  const [sendEmail, setSendEmail] = useState(p.emailOn && !!p.email);
  const [preview, setPreview] = useState(false);
  const t = p.templates.find((x) => x.id === s.tid);
  const amountCents = Math.round(Number(s.amount) * 100) || 0;
  const mail = t
    ? invoiceEmail(p.name, p.facts, { kind: t.kind, amountCents, dueDate: s.due, number: "INV-0000", url: p.isTest ? null : "https://in.xero.com/", note: s.note }, { phone: p.phone })
    : bookingConfirmed(p.name, p.facts, 0, { phone: p.phone });
  const radio = (id: string, title: string, sub: string, disabled = false) => (
    <label key={id || "none"} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${s.tid === id ? "border-brand-blue bg-sky-50" : "border-slate-200"} ${disabled ? "opacity-50" : "cursor-pointer"}`}>
      <input type="radio" name="template" value={id} checked={s.tid === id} disabled={disabled} onChange={() => setS(defaults(id))} className="mt-0.5 h-4 w-4 accent-brand-blue" />
      <span><span className="font-semibold text-slate-900">{title}</span>{id === p.suggestedId && p.why && <span className="ml-1.5 rounded bg-brand-yellow/50 px-1.5 py-0.5 text-[11px] font-semibold">Suggested: {p.why}</span>}<span className="block text-xs text-slate-600">{sub}</span></span>
    </label>
  );
  if (!confirm && !usable.length) return <p className="text-sm text-slate-600">Everything for this booking has been invoiced.</p>;

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={p.bookingId} />
      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium text-slate-700">{confirm ? "Payment before the move" : "Invoice"}</legend>
        {confirm && radio("", "No deposit", "Confirm the booking now")}
        {usable.map((x) => {
          const c = amountFor(x, p.facts.totalCents, p.facts.invoicedCents, p.facts.agreed?.depositCents);
          return radio(x.id, x.name, c != null ? `$${(c / 100).toFixed(2)} including GST` : "Enter the amount below", !p.connected);
        })}
      </fieldset>
      {!p.connected && <p className="text-xs text-slate-600"><a href="/admin/xero" className="font-semibold text-brand-blue underline">Connect Xero</a> to send invoices.</p>}
      {t && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block text-sm font-medium text-slate-700">Amount (incl. GST)<input name="amount" type="number" min="1" step="0.01" required value={s.amount} onChange={(e) => setS({ ...s, amount: e.target.value })} className={`${field} mt-1`} /></label>
            <label className="block text-sm font-medium text-slate-700">Due<input name="due" type="date" min={p.today} required value={s.due} onChange={(e) => setS({ ...s, due: e.target.value })} className={`${field} mt-1`} /></label>
          </div>
          <label className="block text-sm font-medium text-slate-700">Message in the email<textarea name="note" rows={2} maxLength={600} value={s.note} onChange={(e) => setS({ ...s, note: e.target.value })} className={`${field} mt-1`} /></label>
        </div>
      )}
      <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" name="email" checked={sendEmail} disabled={!p.emailOn || !p.email} onChange={(e) => setSendEmail(e.target.checked)} className="h-4 w-4 accent-brand-blue" />Email {p.email || "the customer (no address)"}</label>
      <button type="button" aria-expanded={preview} onClick={() => setPreview(!preview)} className={`${btn.secondary} w-full`}>{preview ? "Hide preview" : "Preview what they'll get"}</button>
      {preview && (
        <div className="space-y-3 rounded-lg border border-slate-200 p-3 text-sm">
          {sendEmail ? <><p><span className="font-semibold">Email subject:</span> {mail.subject}</p><iframe title="Email preview" sandbox="" srcDoc={mail.html} className="h-[560px] w-full rounded border border-slate-200" /></> : <p>No email will be sent.</p>}
          {t && <div><p className="font-semibold">On the Xero invoice</p><p className="mt-1 whitespace-pre-wrap rounded bg-slate-50 p-2 text-xs">{describe(t, p.facts, amountCents)}</p></div>}
        </div>
      )}
      {p.isTest && t && <p className="rounded-lg bg-yellow-50 p-2 text-xs text-yellow-900">Test booking: Xero gets a draft only, with no invoice link.</p>}
      <Alert text={state.error} />
      <button disabled={pending || (confirm && !p.facts.moveDate)} className={`${btn.accent} w-full disabled:opacity-60`}>
        {pending ? "Working…" : t ? `Create invoice${sendEmail ? " and send" : ""}` : `Confirm booking${sendEmail ? " and email customer" : ""}`}
      </button>
      {confirm && !p.facts.moveDate && <p className="text-xs font-medium text-amber-800">Set the moving date first.</p>}
      {confirm && t && p.facts.moveDate && <p className="text-xs text-slate-500">The booking waits on &ldquo;Held&rdquo; and confirms itself once Xero shows the invoice as paid.</p>}
    </form>
  );
}

const LABEL: Record<string, string> = { draft: "Draft", open: "Waiting for payment", paid: "Paid", void: "Cancelled", creating: "Being created" };
export function InvoiceList({ bookingId, invoices, today, emailOn }: { bookingId: string; invoices: (BookingInvoice & { xeroUrl: string | null })[]; today: string; emailOn: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(invoiceButton, {});
  const waiting = invoices.some((i) => i.status === "open" || i.status === "draft");
  const small = "rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60";
  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {invoices.map((i) => (
          <li key={i.id} className="rounded-lg border border-slate-200 p-3 text-sm">
            <div className="flex items-baseline justify-between gap-2"><span className="font-semibold text-slate-900">{i.invoice_number ?? "Invoice"} · <span className="capitalize">{i.kind === "full" ? "full payment" : i.kind}</span></span><span className="font-bold">${(i.amount_cents / 100).toFixed(2)}</span></div>
            <p className={`text-xs ${i.status === "paid" ? "font-semibold text-emerald-700" : i.status === "open" && i.due_date < today ? "font-semibold text-red-700" : "text-slate-600"}`}>
              {i.status === "open" && i.due_date < today ? "Overdue" : LABEL[i.status]}{i.status === "open" ? `, due ${formatNZDate(i.due_date)}` : ""}{i.status === "open" && i.paid_cents > 0 ? `, $${(i.paid_cents / 100).toFixed(2)} paid so far` : ""}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {i.xeroUrl && <a href={i.xeroUrl} target="_blank" rel="noreferrer" className={small}>Open in Xero</a>}
              {["open", "draft"].includes(i.status) && (
                <form action={action} className="flex flex-wrap gap-2" onSubmit={(e) => {
                  const which = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value;
                  if (which === "cancel" && !window.confirm(`Cancel ${i.invoice_number ?? "this invoice"} in Xero? This can't be undone.`)) e.preventDefault();
                  if (which === "resend" && !window.confirm("Email this invoice to the customer again?")) e.preventDefault();
                }}>
                  <input type="hidden" name="id" value={bookingId} /><input type="hidden" name="invoice" value={i.id} />
                  {i.status === "open" && emailOn && <button name="do" value="resend" disabled={pending} className={small}>Email again</button>}
                  <button name="do" value="cancel" disabled={pending} className={`${small} text-red-700`}>Cancel invoice</button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
      <Alert text={state.error} />
      {waiting && <form action={action}><input type="hidden" name="id" value={bookingId} /><button name="do" value="check" disabled={pending} className={`${btn.secondary} w-full`}>{pending ? "Checking…" : "Check Xero for payment"}</button></form>}
    </div>
  );
}
