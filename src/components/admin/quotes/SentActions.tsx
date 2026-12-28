"use client";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Ban, Copy, Download, Mail, MessageSquare, Link2, PencilLine, Phone } from "lucide-react";
import { cancelQuote, copyQuote, recordAnswer, resendQuote, type QuoteResult } from "@/app/admin/(office)/bookings/[ref]/quote/actions";
import { btn, field } from "@/components/admin/ui";
import { Delivered } from "./SendPanel";

/** Everything staff can do with a quote that has already gone out. */
export function SentActions({ id, reference, open, canSend, emailOn, hasDraft, quotable }: { id: string; reference: string; open: boolean; canSend: boolean; emailOn: boolean; hasDraft: boolean; quotable: boolean }) {
  const router = useRouter();
  const [out, setOut] = useState<{ r: QuoteResult; via: string } | null>(null);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [busy, start] = useTransition();
  const run = (f: () => Promise<QuoteResult>, then: (r: QuoteResult) => void) => start(async () => { const r = await f(); if (r.error) { setError(r.error); } else { setError(""); then(r); } });
  const resend = (via: "email" | "sms" | "link") => { if (via !== "email" || window.confirm("Email this quote to the customer again?")) run(() => resendQuote({ id, via }), (r) => setOut({ r, via })); };
  const go = (r: QuoteResult) => router.push(`/admin/bookings/${reference}/quote/${r.id}`);
  const wide = `${btn.secondary} w-full disabled:opacity-60`;
  if (out) return <Delivered r={out.r} via={out.via} reference={reference} />;
  return (
    <div className="space-y-2">
      {open && canSend && quotable && <>
        <button type="button" disabled={busy || !emailOn} onClick={() => resend("email")} className={wide}><Mail aria-hidden className="h-4 w-4" />Email again</button>
        <button type="button" disabled={busy} onClick={() => resend("sms")} className={wide}><MessageSquare aria-hidden className="h-4 w-4" />Text the link</button>
        <button type="button" disabled={busy} onClick={() => resend("link")} className={wide}><Link2 aria-hidden className="h-4 w-4" />Copy message or link</button>
      </>}
      <a href={`/admin/bookings/${reference}/quote/${id}/pdf`} className={wide}><Download aria-hidden className="h-4 w-4" />Download PDF</a>
      <button type="button" disabled={busy} onClick={() => run(() => copyQuote({ id, as: "revision" }), go)} className={`${btn.primary} w-full`}><PencilLine aria-hidden className="h-4 w-4" />{hasDraft ? "Continue the revision" : "Revise quote"}</button>
      <button type="button" disabled={busy} onClick={() => run(() => copyQuote({ id, as: "option" }), go)} className={wide}><Copy aria-hidden className="h-4 w-4" />Copy as another option</button>
      {open && quotable && <details className="rounded-lg border border-slate-200 p-3 text-sm"><summary className="cursor-pointer font-semibold text-slate-800"><Phone aria-hidden className="mr-1.5 inline h-4 w-4" />Customer answered another way</summary>
        <div className="mt-2 space-y-2"><input aria-label="How they answered" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Accepted by phone, Tuesday" className={field} />
          <div className="grid grid-cols-2 gap-2">{canSend && <button type="button" disabled={busy} onClick={() => run(() => recordAnswer({ id, accept: true, note }), () => router.refresh())} className={btn.primary}>Accepted</button>}<button type="button" disabled={busy} onClick={() => run(() => recordAnswer({ id, accept: false, note }), () => router.refresh())} className={btn.secondary}>Declined</button></div></div></details>}
      {open && <button type="button" disabled={busy} onClick={() => { if (window.confirm("Cancel this quote? The customer's link will stop working.")) run(() => cancelQuote({ id }), () => router.refresh()); }} className={`${btn.danger} w-full`}><Ban aria-hidden className="h-4 w-4" />Cancel quote</button>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-2 text-sm font-medium text-red-700">{error}</p>}
    </div>
  );
}
export function DeleteDraft({ id, reference }: { id: string; reference: string }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  return <button type="button" disabled={busy} className={btn.danger} onClick={() => { if (window.confirm("Cancel this draft?")) start(async () => { await cancelQuote({ id }); router.push(`/admin/bookings/${reference}`); }); }}>Cancel draft</button>;
}
