import Link from "next/link";
import { DEMO_MODE } from "@/lib/settings";

export function Submitted({ reference, heading, children, onReset, saved = false }: { reference: string; heading: string; children: React.ReactNode; onReset: () => void; saved?: boolean }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-12" aria-live="polite">
      <div className="rounded-2xl border-2 border-green-700 bg-green-50 p-6">
        <h1 className="text-3xl font-black">{heading}</h1>
        <p className="mt-2 text-lg">Your reference is <strong className="font-mono">{reference}</strong>.</p>
        {DEMO_MODE && (
          <p className="mt-3 rounded-lg bg-brand-yellow/40 px-3 py-2 text-sm font-semibold">
            {saved
              ? "Test mode: this request was saved as a test in our system. It is not a real booking, nothing is held and no payment is due."
              : "Preview only: this request was not sent to Sweet as Mover. No booking is held and no payment is due."}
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

