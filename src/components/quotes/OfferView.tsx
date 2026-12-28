// The quotation as the customer sees it. Also used for the preview in SAM Office, so both always match.
import { Check, Info, X } from "lucide-react";
import { formatNZDate } from "@/lib/dates";
import { formatNZD } from "@/lib/settings";
import { hoursText } from "@/lib/quotes/price";
import type { CustomerOffer } from "@/lib/quotes/present";

const Box = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="rounded-2xl border-2 border-neutral-200 bg-white p-5"><h2 className="text-lg font-black">{title}</h2><div className="mt-3">{children}</div></section>
);
const Ticks = ({ items, no = false }: { items: string[]; no?: boolean }) => (
  <ul className="space-y-1.5">{items.map((x) => <li key={x} className="flex gap-2">{no ? <X aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-neutral-400" /> : <Check aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-brand-orange" />}<span>{x}</span></li>)}</ul>
);

export function OfferPrice({ o }: { o: CustomerOffer }) {
  return (
    <section aria-label="Price" className="rounded-2xl border-2 border-brand-blue bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-blue">{o.hourly ? "Hourly rate" : "Total fixed price"}</p>
      <p className="mt-1 text-4xl font-black">{formatNZD(o.hourly ? o.hourlyCents : o.totalCents)}{o.hourly && <span className="text-lg font-bold"> per hour</span>}</p>
      <p className="text-sm text-neutral-600">New Zealand dollars, including GST</p>
      <dl className="mt-4 space-y-2 border-t border-neutral-200 pt-3 text-sm">
        {o.lines.map((l, n) => <div key={n} className="flex justify-between gap-4"><dt className="text-neutral-700">{l.label}{l.note && <span className="block text-xs text-neutral-500">{l.note}</span>}</dt><dd className="shrink-0 font-semibold">{l.cents == null ? "On actual time" : formatNZD(l.cents)}</dd></div>)}
        {o.totalCents != null && <div className="flex justify-between gap-4 border-t border-neutral-200 pt-2 text-base font-black"><dt>{o.hourly ? "Estimated total" : "Total"}</dt><dd>{formatNZD(o.totalCents)}</dd></div>}
        {o.gstCents != null && <div className="flex justify-between gap-4 text-xs text-neutral-600"><dt>GST included in the total</dt><dd>{formatNZD(o.gstCents)}</dd></div>}
      </dl>
      {o.extraRates.length > 0 && (
        <div className="mt-3 rounded-xl bg-amber-50 p-3 text-sm">
          <p className="font-bold">Charged separately, not in the total</p>
          <ul className="mt-1 space-y-1">{o.extraRates.map((e) => <li key={e.label}>{e.label}: <strong>{formatNZD(e.rateCents)} per hour</strong> including GST{e.hours ? `, about ${hoursText(e.hours)} (estimated ${formatNZD(e.estimateCents)})` : ""}</li>)}</ul>
          {o.withExtrasCents != null && <p className="mt-1">Estimated total with these: <strong>{formatNZD(o.withExtrasCents)}</strong></p>}
        </div>
      )}
      {o.priceNotes.map((n) => <p key={n} className="mt-2 flex gap-2 text-sm text-neutral-700"><Info aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" />{n}</p>)}
      {o.allInclusive && <p className="mt-3 text-sm font-semibold">All-inclusive for the agreed services, with no hidden fees.</p>}
      {o.depositCents > 0 && <p className="mt-3 border-t border-neutral-200 pt-3 text-sm">Deposit to confirm: <strong>{formatNZD(o.depositCents)}</strong></p>}
    </section>
  );
}

export function OfferDetails({ o }: { o: CustomerOffer }) {
  return (
    <div className="space-y-4">
      <Box title={o.title || o.kindLabel}>
        <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
          {o.route.map((r) => <div key={r.label}><dt className="text-sm text-neutral-600">{r.label}</dt><dd className="font-semibold">{r.address}</dd></div>)}
          {o.schedule.map(([k, v]) => <div key={k}><dt className="text-sm text-neutral-600">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
        </dl>
        <p className="mt-4 text-sm text-neutral-600">You asked for: {o.requested}. The date is confirmed once we confirm your booking.</p>
      </Box>
      <Box title="What's included">
        <div className="grid gap-5 sm:grid-cols-2">
          {o.team.length > 0 && <div><p className="mb-2 text-sm font-semibold text-neutral-600">Your team</p><Ticks items={o.team} /></div>}
          {o.included.length > 0 && <div><p className="mb-2 text-sm font-semibold text-neutral-600">Services</p><Ticks items={o.included} /></div>}
        </div>
        {o.equipment && <p className="mt-4 border-t border-neutral-200 pt-3 text-neutral-700">{o.equipment}</p>}
      </Box>
      {o.excluded.length > 0 && <Box title="Not included"><Ticks items={o.excluded} no /></Box>}
      {o.conditions.length > 0 && <Box title="Please note"><ul className="list-disc space-y-1 pl-5">{o.conditions.map((c) => <li key={c}>{c}</li>)}</ul></Box>}
      {o.deposit && <Box title="Payment"><p className="whitespace-pre-line">{o.deposit}</p></Box>}
      <details className="rounded-2xl border-2 border-neutral-200 bg-white p-5"><summary className="cursor-pointer text-lg font-black">Message from {o.sender || "Sweet as Mover"}</summary><p className="mt-3 whitespace-pre-line break-words">{o.message}</p></details>
      <p className="text-sm text-neutral-600">Quote {o.reference}. Sent {formatNZDate(o.sentOn)}, valid until {formatNZDate(o.validUntil)}.</p>
    </div>
  );
}
