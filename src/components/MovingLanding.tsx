import Image from "next/image";
import Link from "next/link";
import { formatNZD } from "@/lib/settings";
import { getPricing } from "@/lib/getPricing";
import { getSite } from "@/lib/getSite";
import type { PricingConfig } from "@/lib/pricingConfig";

type Card = {
  title: string;
  tag: string;
  blurb: string;
  inclusions: string[];
  href: string;
  cta: string;
};

function buildCards(pc: PricingConfig): Card[] {
const hourlyRate = formatNZD(pc.hourly.rates.standard["2"]);
const helperRate = pc.helpers.perHelperCentsPerHour;
return [
  {
    title: "Fixed Price",
    tag: "Online quote",
    blurb: "Tell us where you're moving and what's coming. We'll work out one price for the whole job.",
    inclusions: [
      "Great for single items and smaller moves",
      "Truck and movers included",
      "Price checked by our team before you pay a deposit",
    ],
    href: "/quote",
    cta: "Get my fixed price",
  },
  {
    title: "Hourly Rate",
    tag: "Truck and movers by the hour",
    blurb: "A truck and crew billed by the hour, yard to yard. Best for full house and office moves.",
    inclusions: [
      `Standard from ${hourlyRate}/hour for 2 movers and a truck`,
      "Choose 1 to 4 movers, with optional packing",
      `${pc.hourly.minimumHours}-hour minimum, then ${pc.hourly.incrementMinutes}-minute increments`,
    ],
    href: "/hourly",
    cta: "Price and book hourly",
  },
  {
    title: "Helper Hire",
    tag: "Labour only, no truck",
    blurb: "Got your own trailer or van? Book strong, careful helpers to load, unload or pack.",
    inclusions: [
      helperRate ? `${formatNZD(helperRate)} per helper per hour` : "Per-helper hourly rate (to be confirmed)",
      "Choose 1 to 4 helpers",
      "Optional packing help",
    ],
    href: "/helpers",
    cta: "Book helpers",
  },
];
}

const otherEnquiries = [
  { type: "long-distance", label: "Long-distance moves" },
  { type: "shared-load", label: "Shared loads" },
  { type: "commercial", label: "Commercial and office moves" },
  { type: "winz", label: "WINZ quotes" },
  { type: "storage", label: "Storage" },
];

export async function MovingLanding() {
  const [pricing, site] = await Promise.all([getPricing(), getSite()]);
  const cards = buildCards(pricing);
  return (
    <>
      <section className="relative overflow-hidden bg-brand-blue text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-16">
          <div>
            <h1 className="text-4xl font-black leading-tight tracking-tight md:text-5xl">
              {site.heroHeading}{site.heroHighlight && <> <span className="text-brand-yellow">{site.heroHighlight}</span></>}
            </h1>
            <p className="mt-4 text-lg text-blue-50">
              {site.heroIntro}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <a href="#booking-options" className="rounded-full bg-brand-orange px-6 py-3 text-lg font-bold text-brand-ink shadow hover:bg-brand-yellow">
                Choose how to book
              </a>
              <Link href="/manage-booking" className="rounded-full border-2 border-white px-6 py-3 text-lg font-bold hover:bg-white hover:text-brand-blue">
                Manage my booking
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-2xl shadow-2xl ring-4 ring-white/20">
            <Image
              src="/images/trucks.jpg"
              alt="Two Sweet as Mover trucks parked on a Christchurch street"
              width={1600}
              height={1097}
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="h-auto w-full"
            />
          </div>
        </div>
      </section>

      <section id="booking-options" aria-labelledby="booking-options-heading" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12">
        <h2 id="booking-options-heading" className="text-center text-3xl font-black tracking-tight">
          Choose how you&apos;d like to book
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-neutral-600">
          Three simple options. Each one shows you the price as you go.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {cards.map((c, i) => (
            <article key={c.title} className="flex flex-col rounded-2xl border-2 border-neutral-200 bg-white p-6 shadow-sm transition hover:border-brand-blue">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-yellow font-black text-brand-ink" aria-hidden>
                {i + 1}
              </span>
              <h3 className="mt-3 text-2xl font-black">{c.title}</h3>
              <p className="text-sm font-semibold uppercase tracking-wide text-brand-blue">{c.tag}</p>
              <p className="mt-3 text-neutral-700">{c.blurb}</p>
              <ul className="mt-4 flex-1 space-y-2">
                {c.inclusions.map((inc) => (
                  <li key={inc} className="flex gap-2 text-neutral-800">
                    <span aria-hidden className="font-bold text-brand-orange">✓</span>
                    <span>{inc}</span>
                  </li>
                ))}
              </ul>
              <Link href={c.href} className="mt-6 block rounded-full bg-brand-blue px-5 py-3 text-center text-lg font-bold text-white hover:bg-brand-blue-dark">
                {c.cta}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="manage-heading" className="mx-auto max-w-6xl px-4">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-brand-yellow/30 p-6 md:flex-row md:items-center">
          <div>
            <h2 id="manage-heading" className="text-2xl font-black">Already booked?</h2>
            <p className="text-neutral-700">Check your booking, change the details or update your items.</p>
          </div>
          <Link href="/manage-booking" className="rounded-full bg-brand-ink px-6 py-3 text-lg font-bold text-white hover:bg-neutral-800">
            Manage my booking
          </Link>
        </div>
      </section>

      <section aria-labelledby="other-heading" className="mx-auto max-w-6xl px-4 py-12">
        <h2 id="other-heading" className="text-2xl font-black">Something else?</h2>
        <p className="text-neutral-600">Send us the details and we&apos;ll get back to you with a price.</p>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {otherEnquiries.map((e) => (
            <li key={e.type}>
              <Link href={`/enquiry?type=${e.type}`} className="block rounded-xl border-2 border-neutral-200 px-4 py-4 font-semibold hover:border-brand-orange">
                {e.label} →
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
