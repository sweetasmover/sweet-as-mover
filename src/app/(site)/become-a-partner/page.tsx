import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CalendarCheck, CircleDollarSign, Compass, Handshake, Route, Truck, Wallet } from "lucide-react";

export const metadata: Metadata = {
  title: "Become a Moving Partner",
  description: "Own a truck? Join the Sweet as Mover network of independent moving professionals and choose the jobs that suit you.",
};

const benefits = [
  { icon: Compass, text: "Choose the jobs that suit you" },
  { icon: CalendarCheck, text: "Set your own availability" },
  { icon: Route, text: "Find backloads along your existing routes" },
  { icon: CircleDollarSign, text: "See your earnings before accepting a job" },
  { icon: Wallet, text: "Receive regular payments" },
  { icon: Truck, text: "Continue operating your own business" },
  { icon: Handshake, text: "No upfront membership fees" },
];

const steps = [
  { title: "Apply online", text: "Tell us about your business, your vehicles and where you work. It takes about ten minutes." },
  { title: "We review", text: "We check your details and may ask for documents such as your licence and insurance." },
  { title: "Pick up jobs", text: "Once approved, sign in to see available jobs, the payout for each, and accept the ones you want." },
  { title: "Get paid", text: "Mark jobs complete in the app. Earnings are paid regularly and you can track every payment." },
];

export default function BecomeAPartnerPage() {
  return (
    <>
      <section className="bg-brand-ink text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-12 md:grid-cols-2 md:py-16">
          <div>
            <p className="font-bold uppercase tracking-wider text-brand-yellow">Become a Moving Partner</p>
            <h1 className="mt-2 text-4xl font-black leading-tight tracking-tight md:text-5xl">
              Own a truck? <span className="text-brand-orange">Let&rsquo;s move New Zealand together.</span>
            </h1>
            <p className="mt-4 text-xl font-semibold">More jobs. Less downtime. Grow your business with Sweet as Mover.</p>
            <p className="mt-4 text-lg text-neutral-300">
              Join our network of independent moving professionals and access moving opportunities that suit your schedule,
              location and vehicle capacity. We handle customer enquiries, quotations, bookings and payment administration,
              so you can focus on completing moves.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/become-a-partner/apply" className="rounded-full bg-brand-orange px-6 py-3 text-lg font-bold text-white hover:brightness-110">
                Apply to Become a Partner
              </Link>
              <Link href="/partner/login" className="rounded-full border-2 border-white px-6 py-3 text-lg font-bold text-white hover:bg-white hover:text-brand-ink">
                Existing Partner Login
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl shadow-2xl ring-4 ring-white/10">
            <Image src="/images/trucks.jpg" alt="Moving trucks parked on a Christchurch street"
              width={1600} height={1097} sizes="(min-width: 768px) 50vw, 100vw" className="h-auto w-full" priority />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <h2 className="text-3xl font-black">Why partner with us</h2>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue">
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="pt-2 font-semibold">{text}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-neutral-50">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-3xl font-black">How it works</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-neutral-200">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-orange font-black text-white">{i + 1}</span>
                <h3 className="mt-3 text-lg font-bold">{s.title}</h3>
                <p className="mt-1 text-neutral-700">{s.text}</p>
              </li>
            ))}
          </ol>
          <p className="mt-6 text-sm text-neutral-600">
            We&rsquo;re starting with a pilot in Christchurch. Partners elsewhere in New Zealand are welcome to apply and we&rsquo;ll
            be in touch as jobs open up in your area.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="rounded-2xl bg-brand-blue p-8 text-white md:flex md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-black">Ready to get started?</h2>
            <p className="mt-1 text-blue-50">Applying is free and doesn&rsquo;t commit you to anything.</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 md:mt-0">
            <Link href="/become-a-partner/apply" className="rounded-full bg-brand-orange px-6 py-3 font-bold text-white">Apply to Become a Partner</Link>
            <Link href="/partner/login" className="rounded-full border-2 border-white px-6 py-3 font-bold">Existing Partner Login</Link>
          </div>
        </div>
      </section>
    </>
  );
}
