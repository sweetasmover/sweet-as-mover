import Image from "next/image";
import Link from "next/link";
import { formatNZD } from "@/lib/settings";
import { getPricing } from "@/lib/getPricing";
import { getReviews } from "@/lib/getReviews";
import { getSite } from "@/lib/getSite";
import { aboutPoints, phoneHref } from "@/lib/siteConfig";
import { HeroQuoteStart } from "./HeroQuoteStart";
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
      "Price checked by our team before you pay anything",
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
  const [pricing, site, reviews] = await Promise.all([getPricing(), getSite(), getReviews()]);
  const cards = buildCards(pricing);
  const points = aboutPoints(site).filter((p) => p.title).slice(0, 4);
  const steps = [
    { title: "Tell us about the move", body: "Add your two addresses, a date that suits and what's coming with you." },
    { title: "See your estimate", body: "Your price updates on screen as you add items, with the truck and movers included." },
    { title: "We confirm it with you", body: `Our team checks the details and confirms your price and date. We may ask for a deposit to hold your date, but never before then.` },
  ];
  return (
    <>
      <section className="bg-brand-blue text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-[1.15fr_1fr] md:gap-12 md:py-14">
          <div>
            <h1 className="text-balance text-5xl font-black leading-[1.02] tracking-tight lg:text-7xl">
              {site.heroHeading}{site.heroHighlight && <> <span className="text-brand-yellow">{site.heroHighlight}</span></>}
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white md:text-xl">{site.heroIntro}</p>
            <p className="mt-5 text-white">
              Rather talk it through? Call{" "}
              <a href={phoneHref(site.phone)} className="whitespace-nowrap font-bold underline underline-offset-4 hover:text-brand-yellow">{site.phone}</a>
            </p>
          </div>
          <HeroQuoteStart />
        </div>
        {/* Cropped to the trucks: less road and sky, so the name on the side reads at any size. */}
        <Image
          src="/images/trucks.jpg"
          alt="Two Sweet as Mover trucks parked on a Christchurch street"
          width={1600}
          height={1097}
          preload
          sizes="100vw"
          className="aspect-[16/10] w-full object-cover object-[50%_60%] md:aspect-[5/2] md:object-[50%_58%]"
        />
      </section>

      <section id="booking-options" aria-labelledby="booking-options-heading" className="mx-auto max-w-6xl scroll-mt-24 px-4 py-12">
        <h2 id="booking-options-heading" className="text-center text-3xl font-black tracking-tight">
          Choose how you&apos;d like to book
        </h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-neutral-600">
          Three simple options. Each one shows you the price as you go.
        </p>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {cards.map((c) => (
            <article key={c.title} className="flex flex-col rounded-2xl border-2 border-neutral-200 bg-white p-6 shadow-sm transition hover:border-brand-blue">
              <h3 className="text-2xl font-black">{c.title}</h3>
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

      <section aria-labelledby="how-heading" className="bg-neutral-100">
        <div className="mx-auto max-w-6xl px-4 py-14">
          <h2 id="how-heading" className="text-3xl font-black tracking-tight">How a fixed price works</h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map((st, i) => (
              <li key={st.title} className="flex gap-4">
                <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-yellow text-xl font-black">{i + 1}</span>
                <div>
                  <h3 className="text-xl font-black">{st.title}</h3>
                  <p className="mt-1 text-neutral-700">{st.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="why-heading" className="bg-brand-ink text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-2 md:gap-14 md:py-20">
          <div>
            <h2 id="why-heading" className="text-balance text-3xl font-black leading-tight tracking-tight text-brand-yellow md:text-4xl">
              {site.aboutPromise || "Why move with us?"}
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-neutral-200">
              Christian started Sweet as Mover here in Christchurch and is still hands-on every day, from your first enquiry to working alongside the team on moves.
            </p>
            <Link href="/about" className="mt-5 inline-block font-bold underline underline-offset-4 hover:text-brand-yellow">Read our story</Link>
          </div>
          <ul className="divide-y divide-white/20">
            {points.map((p) => (
              <li key={p.title} className="py-4 first:pt-0">
                <p className="text-lg font-bold">{p.title}</p>
                <p className="text-neutral-300">{p.detail}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {reviews.length > 0 && (
        <section aria-labelledby="reviews-heading" className="mx-auto max-w-6xl px-4 pt-14">
          <h2 id="reviews-heading" className="text-3xl font-black tracking-tight">What our customers say</h2>
          <ul className="mt-6 grid gap-6 md:grid-cols-3">
            {reviews.slice(0, 3).map((r) => (
              <li key={r.id} className="rounded-2xl border-2 border-neutral-200 p-5">
                <p role="img" aria-label={`${r.rating} out of 5 stars`} className="text-xl text-brand-orange">{"★".repeat(r.rating)}</p>
                <p className="mt-2 line-clamp-6 text-neutral-800">&ldquo;{r.body}&rdquo;</p>
                <p className="mt-3 font-bold">{r.author_name}{r.suburb && <span className="font-normal text-neutral-600">, {r.suburb}</span>}</p>
              </li>
            ))}
          </ul>
          <Link href="/reviews" className="mt-5 inline-block font-bold text-brand-blue underline underline-offset-4">Read all reviews</Link>
        </section>
      )}

      <section aria-labelledby="manage-heading" className="mx-auto max-w-6xl px-4 pt-14">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl bg-brand-yellow/30 p-6 md:flex-row md:items-center">
          <div>
            <h2 id="manage-heading" className="text-2xl font-black">Already booked?</h2>
            <p className="text-neutral-700">Call or email us to check, change or cancel your booking.</p>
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
              <Link href="/contact" className="block rounded-xl border-2 border-neutral-200 px-4 py-4 font-semibold hover:border-brand-orange">
                {e.label} →
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
