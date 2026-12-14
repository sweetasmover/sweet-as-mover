import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "About us" };

export default async function AboutPage() {
  const site = await getSite();
  const story = site.aboutStory.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const points = site.aboutPoints.split("\n").map((p) => p.trim()).filter(Boolean);
  return (
    <>
      <section className="bg-brand-blue text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-14">
          <div>
            <h1 className="text-4xl font-black leading-tight tracking-tight md:text-5xl">{site.aboutHeading}</h1>
            <p className="mt-4 text-lg text-blue-50">{site.aboutIntro}</p>
          </div>
          <div className="overflow-hidden rounded-2xl shadow-2xl ring-4 ring-white/20">
            <Image src="/images/trucks.jpg" alt="Two Sweet as Mover trucks parked on a Christchurch street"
              width={1600} height={1097} sizes="(min-width: 768px) 50vw, 100vw" className="h-auto w-full" priority />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-12">
        {story.length > 0 && (
          <section aria-labelledby="story-heading" className="mb-12">
            <h2 id="story-heading" className="text-2xl font-black">Our story</h2>
            {story.map((p, i) => <p key={i} className="mt-4 whitespace-pre-line text-lg text-neutral-800">{p}</p>)}
          </section>
        )}
        {points.length > 0 && (
          <section aria-labelledby="why-heading">
            <h2 id="why-heading" className="text-2xl font-black">Why book with us</h2>
            <ul className="mt-4 space-y-3">
              {points.map((p) => (
                <li key={p} className="flex gap-3 text-lg text-neutral-800">
                  <span aria-hidden className="font-bold text-brand-orange">✓</span><span>{p}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="mt-12 rounded-2xl bg-brand-yellow/30 p-6">
          <h2 className="text-2xl font-black">Ready to move?</h2>
          <p className="mt-1 text-neutral-700">Get a price online, or call us on <a href={phoneHref(site.phone)} className="whitespace-nowrap font-semibold text-brand-blue underline">{site.phone}</a>.</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Link href="/moving" className="rounded-full bg-brand-blue px-6 py-3 font-bold text-white">See booking options</Link>
            <Link href="/contact" className="rounded-full border-2 border-brand-blue px-6 py-3 font-bold text-brand-blue">Contact us</Link>
          </div>
        </section>
      </div>
    </>
  );
}
