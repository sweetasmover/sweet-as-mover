import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { CheckCircle2, Download } from "lucide-react";
import { OfferDetails, OfferPrice } from "@/components/quotes/OfferView";
import { formatNZDate, todayNZ } from "@/lib/dates";
import { getSite } from "@/lib/getSite";
import { formatNZD } from "@/lib/settings";
import { phoneHref } from "@/lib/siteConfig";
import { QUOTABLE, liveStatus, optionName } from "@/lib/quotes/catalogue";
import { priceLabel } from "@/lib/quotes/emails";
import { offerByToken } from "@/lib/quotes/server";
import { AnswerForm, Viewed } from "./AnswerForm";

export const metadata: Metadata = { title: "Your quotation", robots: { index: false, follow: false }, referrer: "no-referrer" };

async function Quotation({ params }: { params: Promise<{ token: string }> }) {
  await connection();
  const [{ token }, site] = await Promise.all([params, getSite()]);
  const p = await offerByToken(token);
  const contact = <p className="mt-3">Call us on <a href={phoneHref(site.phone)} className="font-semibold text-brand-blue underline">{site.phone}</a> or email <a href={`mailto:${site.email}`} className="font-semibold text-brand-blue underline">{site.email}</a>.</p>;
  const today = todayNZ();
  const status = p ? liveStatus(p.row, today) : "missing";
  const open = (s: string) => s === "sent" || s === "viewed";
  const others = p?.siblings.filter((s) => open(liveStatus(s, today))) ?? [];
  const newer = p?.siblings.find((s) => s.option_no === p.row.option_no && s.version > p.row.version && (open(liveStatus(s, today)) || s.status === "accepted"));

  if (!p || status === "revised" || status === "cancelled") {
    const chosen = p?.siblings.find((s) => s.status === "accepted");
    const next = newer ?? chosen ?? others[0];
    return (
      <section className="mx-auto max-w-2xl px-4 py-16"><h1 className="text-3xl font-black">{newer ? "We've updated this quotation" : "This quotation isn't available"}</h1>
        <p className="mt-3 text-lg">{newer ? "Please use the latest version instead." : chosen ? "You accepted a different option." : "The link may be incomplete, or the quotation may have been withdrawn."}</p>
        {next && <Link href={`/quotation/${next.token}`} className="mt-5 inline-block rounded-full bg-brand-orange px-6 py-3 font-bold">{newer ? "See the latest quotation" : chosen ? "See the option you accepted" : "See the current quotation"}</Link>}{contact}</section>
    );
  }
  const o = p.row.offer;
  const live = open(status) && QUOTABLE.includes(p.bookingStatus);
  const several = others.length > 0;
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8">
      {p.row.status === "sent" && live && <Viewed token={token} />}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-3xl font-black md:text-4xl">Your quotation</h1><p className="mt-1 text-lg text-neutral-700">Prepared for {o.customerName}{several ? `. ${optionName(p.row.option_no)}` : ""}</p></div>
        <a href={`/quotation/${token}/pdf`} className="inline-flex items-center gap-2 rounded-full border-2 border-brand-blue px-5 py-2.5 font-bold text-brand-blue"><Download aria-hidden className="h-5 w-5" />Download PDF</a>
      </header>

      {status === "accepted" && <div role="status" className="mt-6 rounded-2xl border-2 border-green-700 bg-green-50 p-5"><p className="flex items-center gap-2 text-xl font-black"><CheckCircle2 aria-hidden className="h-6 w-6 text-green-700" />Thank you, you&apos;ve accepted this quotation</p>
        <p className="mt-2">{["confirmed", "in_progress", "completed"].includes(p.bookingStatus) ? "Your booking is confirmed." : p.invoiceUrl ? "Your booking is confirmed once your payment arrives." : o.depositCents > 0 ? `Your booking isn't confirmed yet. We'll send you an invoice for the ${formatNZD(o.depositCents)} deposit with the payment details.` : "Your booking isn't confirmed yet. We'll check the date and confirm it with you in writing."}</p>
        {p.invoiceUrl && <a href={p.invoiceUrl} className="mt-4 inline-block rounded-full bg-brand-orange px-6 py-3 font-bold">View and pay your invoice</a>}</div>}
      {status === "declined" && <div role="status" className="mt-6 rounded-2xl bg-neutral-100 p-5"><p className="text-lg font-bold">You&apos;ve declined this quotation. Thanks for letting us know.</p>{contact}</div>}
      {status === "expired" && <div className="mt-6 rounded-2xl bg-amber-50 p-5"><p className="text-lg font-bold">This quotation expired on {formatNZDate(p.row.valid_until!)}.</p><p>Get in touch and we&apos;ll send you an up-to-date one.</p>{contact}</div>}
      {open(status) && !live && <div className="mt-6 rounded-2xl bg-amber-50 p-5"><p className="text-lg font-bold">This quotation can&apos;t be answered online any more.</p>{contact}</div>}

      {live && several && <nav aria-label="Your options" className="mt-6"><p className="font-bold">You have {others.length + 1} options to choose from</p>
        <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{[p.row, ...others].sort((a, b) => a.option_no - b.option_no).map((x) => { const on = x.id === p.row.id; return (
          <li key={x.id}><Link href={`/quotation/${x.token}`} aria-current={on ? "page" : undefined} className={`block h-full rounded-2xl border-2 p-4 ${on ? "border-brand-blue bg-blue-50" : "border-neutral-200 hover:border-brand-blue"}`}><span className="text-sm font-semibold text-brand-blue">{optionName(x.option_no)}{on ? ", showing now" : ""}</span><span className="block text-xl font-black">{priceLabel(x.offer)}</span><span className="block text-sm text-neutral-700">{x.offer.title || x.offer.team.slice(0, 2).join(", ")}</span></Link></li>); })}</ul></nav>}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px] [&>*]:min-w-0">
        <div className="order-2 lg:order-1"><OfferDetails o={o} />{live && <a href="#answer" className="mt-5 block rounded-full bg-brand-orange px-6 py-4 text-center text-lg font-black lg:hidden">Accept or decline</a>}</div>
        <div className="order-1 space-y-4 lg:order-2 lg:sticky lg:top-24 lg:self-start"><OfferPrice o={o} />{live && <AnswerForm token={token} name={o.customerName} price={priceLabel(o)} option={several ? optionName(p.row.option_no) : ""} />}
          <p className="text-sm text-neutral-700">Questions? Call <a href={phoneHref(site.phone)} className="font-semibold text-brand-blue underline">{site.phone}</a>.</p></div>
      </div>
    </div>
  );
}
export default function QuotationPage({ params }: PageProps<"/quotation/[token]">) {
  return <Suspense fallback={<div className="mx-auto max-w-2xl px-4 py-16"><p className="text-lg">Opening your quotation…</p></div>}><Quotation params={params} /></Suspense>;
}
