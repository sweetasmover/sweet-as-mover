"use client";
import type { Estimate } from "@/lib/pricing";
import { formatNZD } from "@/lib/settings";
import { usePricing } from "./../PricingProvider";

export function PriceSummary({ title, estimate, ready, children, inclusions, quoteNote }: {
  title: string; estimate: Estimate; ready: boolean; children?: React.ReactNode; inclusions?: string[]; quoteNote?: string;
}) {
  const pc = usePricing();
  const total = ready ? estimate.totalCents : null;
  return (
    <aside aria-label="Price summary" className="rounded-2xl border-2 border-brand-blue bg-white p-5 shadow-sm">
      <p className="text-sm font-semibold uppercase tracking-wide text-brand-blue">{title}</p>
      <p className="mt-1 text-4xl font-black" aria-live="polite">
        {estimate.needsQuote && ready ? "Quote needed" : formatNZD(total)}
      </p>
      {estimate.needsQuote && ready && (
        <p className="mt-1 text-sm text-neutral-700">{quoteNote ?? "Some options don't have a set price yet. Send your details and we'll confirm the price with you."}</p>
      )}
      {ready && (
        <dl className="mt-4 space-y-2 text-sm">
          {estimate.lines.map((l) => (
            <div key={l.label} className="flex justify-between gap-4">
              <dt className="text-neutral-700">{l.label}</dt>
              <dd className="font-semibold">{l.cents == null ? "Price on request" : formatNZD(l.cents)}</dd>
            </div>
          ))}
          {estimate.totalCents != null && (
            <>
              <div className="flex justify-between gap-4 border-t pt-2">
                <dt>Deposit, if needed ({pc.depositPercent}%)</dt><dd className="font-semibold">{formatNZD(estimate.depositCents)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt>Estimated balance</dt><dd className="font-semibold">{formatNZD(estimate.balanceCents)}</dd>
              </div>
            </>
          )}
        </dl>
      )}
      {inclusions && (
        <ul className="mt-4 space-y-1 text-sm">
          {inclusions.map((i) => <li key={i} className="flex gap-2"><span aria-hidden className="text-brand-orange">✓</span>{i}</li>)}
        </ul>
      )}
      <p className="mt-4 text-xs text-neutral-500">{pc.gstNote}.</p>
      {children}
    </aside>
  );
}

/** Slim bar pinned to the bottom of the screen on phones so the price is always visible. */
export function MobilePriceBar({ estimate, ready, targetId }: { estimate: Estimate; ready: boolean; targetId: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t-2 border-brand-blue bg-white px-4 py-3 shadow-[0_-4px_12px_rgba(0,0,0,0.08)] lg:hidden">
      <div>
        <p className="text-xs font-semibold uppercase text-neutral-600">Estimated total</p>
        <p className="text-2xl font-black" aria-live="polite">{estimate.needsQuote && ready ? "Quote needed" : formatNZD(ready ? estimate.totalCents : null)}</p>
      </div>
      <a href={`#${targetId}`} className="rounded-full bg-brand-blue px-4 py-2 font-bold text-white">Details</a>
    </div>
  );
}
