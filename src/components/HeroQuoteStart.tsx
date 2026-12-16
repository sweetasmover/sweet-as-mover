"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { AddressField } from "./form/AddressField";
import { newStop, type Stop } from "./form/StopsEditor";
import { QUOTE_DRAFT_KEY } from "@/lib/quoteDraft";

/**
 * Home page quote starter. The two addresses are put into the saved quote form (this browser only, never the URL),
 * so the customer carries on from where they started. Both boxes are optional here; the quote form checks them.
 */
export function HeroQuoteStart() {
  const router = useRouter();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  function start(e: React.FormEvent) {
    e.preventDefault();
    if (from.trim() || to.trim()) {
      try {
        const draft = JSON.parse(window.localStorage.getItem(QUOTE_DRAFT_KEY) ?? "{}") as { stops?: Stop[] };
        const stops = draft.stops?.length ? [...draft.stops] : [newStop("pickup"), newStop("dropoff")];
        // A different address is a different place, so its old stairs and restrictions don't carry over.
        const fill = (kind: Stop["kind"], address: string) => {
          const i = stops.findIndex((s) => s.kind === kind);
          if (address && i >= 0 && stops[i].address !== address) stops[i] = { ...newStop(kind), address };
        };
        fill("pickup", from.trim());
        fill("dropoff", to.trim());
        window.localStorage.setItem(QUOTE_DRAFT_KEY, JSON.stringify({ ...draft, step: 1, stops }));
      } catch { /* storage blocked: the quote form just starts empty */ }
    }
    router.push("/quote");
  }

  return (
    <form onSubmit={start} noValidate aria-labelledby="hero-quote-heading" className="rounded-2xl bg-white p-5 text-brand-ink shadow-xl md:p-6">
      <h2 id="hero-quote-heading" className="text-2xl font-black tracking-tight">Where are you moving?</h2>
      <div className="mt-4 space-y-3">
        <AddressField label="From" value={from} onChange={setFrom} compact />
        <AddressField label="To" value={to} onChange={setTo} compact />
      </div>
      <button type="submit" className="mt-5 block w-full rounded-full bg-brand-orange px-6 py-3.5 text-lg font-bold text-brand-ink hover:bg-brand-yellow">
        Get Instant Quote
      </button>
      <p className="mt-3 text-center text-sm text-neutral-600">No deposit until we&apos;ve confirmed your price.</p>
    </form>
  );
}
