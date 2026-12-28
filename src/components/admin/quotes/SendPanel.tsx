"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Copy, Download, Link2, Mail, MessageSquare } from "lucide-react";
import { sendQuote, type QuoteResult } from "@/app/admin/(office)/bookings/[ref]/quote/actions";
import { Card, btn } from "@/components/admin/ui";
import { OfferDetails, OfferPrice } from "@/components/quotes/OfferView";
import { optionName } from "@/lib/quotes/catalogue";
import { priceLabel } from "@/lib/quotes/emails";
import type { CustomerOffer } from "@/lib/quotes/present";
import { Tick } from "./inputs";

export type OtherDraft = { id: string; option: number; title: string; price: string };

export function CopyButton({ text, label, className = btn.secondary }: { text: string; label: string; className?: string }) {
  const [done, setDone] = useState<"" | "ok" | "no">("");
  return <><button type="button" className={className} onClick={async () => { try { await navigator.clipboard.writeText(text); setDone("ok"); } catch { setDone("no"); } setTimeout(() => setDone(""), 4000); }}><Copy aria-hidden className="h-4 w-4" />{done === "ok" ? "Copied" : label}</button>
    {done === "no" && <textarea readOnly aria-label="Copy this text" value={text} rows={4} onFocus={(e) => e.target.select()} className="w-full rounded-lg border border-slate-300 p-2 text-xs" />}</>;
}

/** After a quote has gone: what happened, and the link and message to use elsewhere. */
export function Delivered({ r, via, reference }: { r: QuoteResult; via: string; reference: string }) {
  const bad = via === "email" && !r.emailed;
  return (
    <div className="space-y-3">
      <p role="status" className={`rounded-lg px-4 py-3 text-sm font-medium ${bad ? "bg-amber-50 text-amber-900" : "bg-emerald-50 text-emerald-900"}`}>
        {via === "email" ? (bad ? "The quote is ready, but the email didn't send. Copy the message below and send it yourself." : "Quote emailed to the customer.") : via === "sms" ? "The quote is ready. Open the text message below and press send on your phone." : "The quote is ready. Copy the message or the link and send it yourself."}
      </p>
      {r.smsHref && <a href={r.smsHref} className={`${btn.accent} w-full`}><MessageSquare aria-hidden className="h-4 w-4" />Open the text message</a>}
      <div className="flex flex-wrap gap-2">{r.message && <CopyButton text={r.message} label="Copy quote message" />}{r.url && <CopyButton text={r.url} label="Copy link only" />}</div>
      {r.url && <p className="break-all rounded-lg bg-slate-50 p-2 font-mono text-xs text-slate-700">{r.url}</p>}
      <Link href={`/admin/bookings/${reference}`} className={`${btn.primary} w-full`}>Back to the booking</Link>
    </div>
  );
}

export function SendPanel(p: {
  id: string; reference: string; email: string; phone: string; emailOn: boolean; canSend: boolean; isTest: boolean; option: number; version: number;
  offer: CustomerOffer; drafts: OtherDraft[]; warnings: string[]; onBack: () => void;
}) {
  const [also, setAlso] = useState<string[]>([]);
  const [tab, setTab] = useState<"page" | "message">("page");
  const [sent, setSent] = useState<{ r: QuoteResult; via: string } | null>(null);
  const [err, setErr] = useState<QuoteResult | null>(null);
  const [busy, start] = useTransition();
  const send = (via: "email" | "sms" | "link") => {
    if (via === "email" && !window.confirm(`Email this quote to ${p.email}?`)) return;
    start(async () => { const r = await sendQuote({ id: p.id, also, via }); if (r.error || r.problems) setErr(r); else { setErr(null); setSent({ r, via }); window.scrollTo({ top: 0 }); } });
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px] [&>*]:min-w-0">
      <aside className="space-y-4 lg:order-2 lg:sticky lg:top-6 lg:self-start">
        <Card title={sent ? "Quote sent" : `Send ${optionName(p.option)}`} icon={Mail}>
          {sent ? <Delivered r={sent.r} via={sent.via} reference={p.reference} /> : <div className="space-y-3">
            <p className="text-2xl font-bold">{priceLabel(p.offer)}<span className="block text-sm font-normal text-slate-500">including GST</span></p>
            {p.drafts.length > 0 && <fieldset className="rounded-lg border border-slate-200 p-3"><legend className="px-1 text-sm font-semibold">Send with it, so the customer can choose</legend>
              {p.drafts.map((d) => <Tick key={d.id} label={`${optionName(d.option)}${d.title ? `, ${d.title}` : ""}: ${d.price}`} checked={also.includes(d.id)} onChange={(on) => setAlso(on ? [...also, d.id] : also.filter((x) => x !== d.id))} />)}</fieldset>}
            {p.warnings.length > 0 && <ul className="space-y-1 rounded-lg bg-amber-50 p-2 text-sm text-amber-900">{p.warnings.map((w) => <li key={w}>{w}</li>)}</ul>}
            {p.isTest && <p className="rounded-lg bg-yellow-50 p-2 text-xs text-yellow-900">This is a test booking, but the email still goes to the address on it.</p>}
            {p.canSend ? <>
              <button type="button" disabled={busy || !p.emailOn || !p.email} onClick={() => send("email")} className={`${btn.accent} w-full disabled:opacity-60`}><Mail aria-hidden className="h-4 w-4" />{busy ? "Sending…" : "Send by email"}</button>
              {!p.emailOn && <p className="text-xs text-slate-600">Email sending is off. Text the link or copy the message instead.</p>}
              <button type="button" disabled={busy || !p.phone} onClick={() => send("sms")} className={`${btn.secondary} w-full disabled:opacity-60`}><MessageSquare aria-hidden className="h-4 w-4" />Send the link by text</button>
              <button type="button" disabled={busy} onClick={() => send("link")} className={`${btn.secondary} w-full disabled:opacity-60`}><Link2 aria-hidden className="h-4 w-4" />Get a link to send myself</button>
            </> : <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">The draft is saved. The owner or an admin needs to check and send it.</p>}
            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3"><CopyButton text={p.offer.message} label="Copy quote message" /><a href={`/admin/bookings/${p.reference}/quote/${p.id}/pdf`} className={btn.secondary}><Download aria-hidden className="h-4 w-4" />Draft PDF</a></div>
            {err && <div role="alert" className="rounded-lg bg-red-50 p-3 text-sm font-medium text-red-700">{err.error}{err.problems && <ul className="list-disc pl-5">{err.problems.map((x) => <li key={x}>{x}</li>)}</ul>}</div>}
            <button type="button" onClick={p.onBack} className="w-full text-sm font-medium text-slate-500 hover:text-brand-blue">← Back to editing</button>
          </div>}
        </Card>
      </aside>
      <div>
        <div className="mb-3 flex gap-1 rounded-xl bg-slate-200/60 p-1">{([["page", "Customer's page"], ["message", "Message"]] as const).map(([id, l]) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`flex-1 rounded-lg px-3 py-1.5 text-sm font-medium ${tab === id ? "bg-white shadow-sm" : "text-slate-600"}`}>{l}</button>)}</div>
        {tab === "page" ? <div className="space-y-4"><OfferPrice o={p.offer} /><OfferDetails o={p.offer} /></div> : <Card><p className="whitespace-pre-wrap break-words text-sm">{p.offer.message}</p></Card>}
      </div>
    </div>
  );
}
