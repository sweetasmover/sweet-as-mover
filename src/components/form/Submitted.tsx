import Link from "next/link";
import { DEMO_MODE } from "@/lib/settings";

export function Submitted({ reference, heading, children, onReset }: { reference: string; heading: string; children: React.ReactNode; onReset: () => void }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-12" aria-live="polite">
      <div className="rounded-2xl border-2 border-green-700 bg-green-50 p-6">
        <h1 className="text-3xl font-black">{heading}</h1>
        <p className="mt-2 text-lg">Your reference is <strong className="font-mono">{reference}</strong>.</p>
        {DEMO_MODE && (
          <p className="mt-3 rounded-lg bg-brand-yellow/40 px-3 py-2 text-sm font-semibold">
            Preview only: this request was saved in this browser and has not been sent to Sweet as Mover. No booking is held and no payment is due.
          </p>
        )}
        <div className="mt-4 space-y-2">{children}</div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/moving" className="rounded-full bg-brand-blue px-5 py-3 font-bold text-white">Back to booking options</Link>
          <button type="button" onClick={onReset} className="rounded-full border-2 border-brand-blue px-5 py-3 font-bold text-brand-blue">Start a new booking</button>
        </div>
      </div>
    </section>
  );
}

export function makeReference(prefix: string): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  bytes.forEach((b) => (s += chars[b % chars.length]));
  return `SAM-${prefix}-${s}`;
}
