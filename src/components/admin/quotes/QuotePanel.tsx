import Link from "next/link";
import { FilePlus2, FileText } from "lucide-react";
import { Card, btn } from "@/components/admin/ui";
import { QUOTE_STATUSES, bookingQuoteStatus, kindShort, liveStatus, optionName } from "@/lib/quotes/catalogue";
import { moveDateText, startText } from "@/lib/quotes/message";
import type { OfferRow } from "@/lib/quotes/server";
import { formatNZD } from "@/lib/settings";

export function QuoteBadge({ status, full = false }: { status: string; full?: boolean }) {
  const s = QUOTE_STATUSES[status] ?? QUOTE_STATUSES.draft;
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${s.tone}`}>{full && !s.label.startsWith("Quote") ? `Quote ${s.label.toLowerCase()}` : s.label}</span>;
}

/** Every quote made for this booking, newest version first within each option. */
export function QuotePanel({ reference, offers, today, when, open }: { reference: string; offers: OfferRow[]; today: string; when: (iso: string) => string; open: boolean }) {
  if (!open && !offers.length) return null;
  return (
    <Card title={<>Quotations <QuoteBadge status={bookingQuoteStatus(offers, today)} /></>} icon={FileText}
      actions={open && offers.length > 0 && <Link href={`/admin/bookings/${reference}/quote/new`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-blue"><FilePlus2 aria-hidden className="h-4 w-4" />Add option</Link>}>
      {offers.length === 0 ? <div className="text-sm text-slate-600"><p>No quotations yet. The details on this page are filled in for you.</p><Link href={`/admin/bookings/${reference}/quote/new`} className={`${btn.accent} mt-3`}>Create Quote Offer</Link></div> : (
        <ul className="space-y-2">{offers.map((o) => {
          const status = liveStatus(o, today), old = ["revised", "cancelled"].includes(status), i = o.input;
          return <li key={o.id}><Link href={`/admin/bookings/${reference}/quote/${o.id}`} className={`block rounded-lg border p-3 text-sm hover:border-brand-blue/40 ${old ? "border-slate-100 bg-slate-50 text-slate-500" : "border-slate-200"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{optionName(o.option_no)}{o.version > 1 ? `, version ${o.version}` : ""}{o.title ? ` · ${o.title}` : ""}</p><span className="flex items-center gap-2"><strong className="text-base">{o.hourly ? `${formatNZD(i.pricing.hourlyCents)}/h${o.total_cents != null ? `, about ${formatNZD(o.total_cents)}` : ""}` : formatNZD(o.total_cents)}</strong><QuoteBadge status={status} /></span></div>
            <p className="mt-1 text-xs">{[kindShort(o.kind), ...i.vehicles.map((v) => `${v.qty > 1 ? `${v.qty} × ` : ""}${v.name}`), i.movers ? `${i.movers} mover${i.movers === 1 ? "" : "s"}` : "", `${moveDateText(i.schedule)}${startText(i.schedule) ? `, ${startText(i.schedule)}` : ""}`].filter(Boolean).join(" · ")}</p>
            <p className="mt-1 text-xs text-slate-500">{o.sent_at ? `Sent by ${o.sent_by_name} ${when(o.sent_at)}` : `Drafted by ${o.created_by_name} ${when(o.created_at)}`}{o.viewed_at ? ` · viewed ${when(o.viewed_at)}` : ""}{o.responded_at ? ` · ${o.status === "declined" ? "declined" : "accepted"} by ${o.response_name} ${when(o.responded_at)}` : ""}</p>
            {o.response_note && <p className="mt-1 text-xs italic">&ldquo;{o.response_note}&rdquo;</p>}
          </Link></li>;
        })}</ul>
      )}
    </Card>
  );
}
