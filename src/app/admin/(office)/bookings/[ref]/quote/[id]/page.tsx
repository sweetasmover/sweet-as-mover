import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { BuilderPage } from "@/components/admin/quotes/BuilderPage";
import { QuoteBadge } from "@/components/admin/quotes/QuotePanel";
import { Delivered } from "@/components/admin/quotes/SendPanel";
import { DeleteDraft, SentActions } from "@/components/admin/quotes/SentActions";
import { Card, PageHeader, PageSkeleton } from "@/components/admin/ui";
import { OfferDetails, OfferPrice } from "@/components/quotes/OfferView";
import { requireOffice } from "@/lib/admin/auth";
import { formatNZDate, todayNZ } from "@/lib/dates";
import { emailReady } from "@/lib/email";
import { QUOTABLE, liveStatus, optionName } from "@/lib/quotes/catalogue";
import { buildOffer, loadBookingForQuote, loadOffer, loadOffers, quoteUrl, smsFor } from "@/lib/quotes/server";
import { getQuoteSettings } from "@/lib/quotes/settings";

export const metadata: Metadata = { title: "Quote", robots: { index: false } };
const nzTime = (iso: string) => new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));

async function Quote({ params, searchParams }: { params: Promise<{ ref: string; id: string }>; searchParams: Promise<{ sent?: string }> }) {
  await connection();
  const [me, { ref, id }, { sent }] = await Promise.all([requireOffice(), params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const [b, o] = await Promise.all([loadBookingForQuote({ reference: decodeURIComponent(ref) }), loadOffer(id)]);
  if (!b || !o || o.booking_id !== b.id) notFound();
  const name = `${optionName(o.option_no)}${o.version > 1 ? `, version ${o.version}` : ""}`;
  if (o.status === "draft")
    return <><PageHeader back={{ href: `/admin/bookings/${b.reference}`, label: b.reference }} title={`Quote for ${b.customer.full_name}`} subtitle={<span className="flex items-center gap-2">{name}<QuoteBadge status="draft" /></span>} actions={<DeleteDraft id={o.id} reference={b.reference} />} /><BuilderPage booking={b} me={me} draft={o} /></>;

  const [{ general }, emailOn, all] = await Promise.all([getQuoteSettings(), emailReady(), loadOffers(b.id)]);
  const today = todayNZ(), status = liveStatus(o, today);
  const offer = o.offer ?? buildOffer(o.input, b, general, me);
  const events: [string, string | null][] = [
    [`Created by ${o.created_by_name}`, o.created_at], [`Sent by ${o.sent_by_name}${o.sent_via === "email" ? ", by email" : o.sent_via === "sms" ? ", by text" : ", link copied"}`, o.sent_at],
    ["Opened by the customer", o.viewed_at], [`Sent again (${o.send_count} times in all)`, o.send_count > 1 ? o.last_sent_at : null],
    [`${o.status === "declined" ? "Declined" : "Accepted"} by ${o.response_name}`, o.responded_at],
  ];
  return (
    <>
      <PageHeader back={{ href: `/admin/bookings/${b.reference}`, label: b.reference }} title={`Quote for ${b.customer.full_name}`} subtitle={<span className="flex flex-wrap items-center gap-2">{name}<QuoteBadge status={status} />{o.valid_until && ["sent", "viewed"].includes(status) && <span>valid until {formatNZDate(o.valid_until)}</span>}</span>} />
      {status === "accepted" && b.status === "quoted" && <p className="mb-5 rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-900">The customer accepted this quote. The booking isn&apos;t confirmed yet. {o.deposit_cents ? "Send the deposit invoice" : "Confirm it"} from the booking page.</p>}
      <div className="grid gap-6 lg:grid-cols-[1fr_320px] [&>*]:min-w-0">
        <div className="space-y-4"><OfferPrice o={offer} /><OfferDetails o={offer} />{o.input.internalNote && <Card title="Internal note"><p className="whitespace-pre-wrap text-sm">{o.input.internalNote}</p></Card>}</div>
        <aside className="order-first space-y-4 lg:order-none">
          {sent && ["email", "failed", "sms", "link"].includes(sent) && o.token && ["sent", "viewed"].includes(status) && <Card title="Quote sent">
            <Delivered reference={b.reference} via={sent === "failed" ? "email" : sent} r={{ emailed: sent === "email", url: quoteUrl(o.token), message: `${offer.message}\n\nView and accept your quote: ${quoteUrl(o.token)}`, ...(sent === "sms" ? { smsHref: smsFor(general.smsText, o.input.customerFirstName, b.customer.phone, quoteUrl(o.token)) } : {}) }} /></Card>}
          <Card title="Actions"><SentActions id={o.id} reference={b.reference} open={["sent", "viewed"].includes(status)} quotable={QUOTABLE.includes(b.status)} emailOn={emailOn && !!b.customer.email} canSend={general.officeCanSend || ["owner", "admin"].includes(me.role)} hasDraft={all.some((x) => x.option_no === o.option_no && x.status === "draft")} /></Card>
          <Card title="History"><ol className="space-y-2 text-sm">{events.filter(([, at]) => at).map(([t, at]) => <li key={t}><p className="font-medium">{t}</p><p className="text-xs text-slate-500">{nzTime(at!)}</p></li>)}</ol>
            {o.response_note && <p className="mt-3 rounded-lg bg-slate-50 p-2 text-sm">&ldquo;{o.response_note}&rdquo;</p>}
            {o.terms_version && <p className="mt-2 text-xs text-slate-500">Agreed to terms version {o.terms_version}</p>}</Card>
        </aside>
      </div>
    </>
  );
}
export default function QuotePage({ params, searchParams }: PageProps<"/admin/bookings/[ref]/quote/[id]">) {
  return <Suspense fallback={<PageSkeleton />}><Quote params={params} searchParams={searchParams as Promise<{ sent?: string }>} /></Suspense>;
}
