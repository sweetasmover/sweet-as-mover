import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckCircle2, HeartHandshake, Target } from "lucide-react";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "About us",
  description: "Sweet as Mover is a locally owned and operated moving company in Christchurch, New Zealand.",
};

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);
/** "Title – detail" -> { title, detail } */
const splitPoint = (p: string) => {
  const m = p.match(/^(.{2,60}?)\s+[–—-]\s+(.+)$/);
  return m ? { title: m[1], detail: m[2] } : { title: "", detail: p };
};

export default async function AboutPage() {
  const site = await getSite();
  const story = site.aboutStory.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  const points = lines(site.aboutPoints).map(splitPoint);
  const services = lines(site.aboutServices);
  return (
    <>
      <section className="bg-brand-blue text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-14">
          <div>
            <p className="font-bold uppercase tracking-wider text-brand-yellow">About us</p>
            <h1 className="mt-2 text-4xl font-black leading-tight tracking-tight md:text-5xl">{site.aboutHeading}</h1>
            <p className="mt-4 text-lg text-blue-50">{site.aboutIntro}</p>
          </div>
          <div className="overflow-hidden rounded-2xl shadow-2xl ring-4 ring-white/20">
            <Image src="/images/trucks.jpg" alt="Two Sweet as Mover trucks parked on a Christchurch street"
              width={1600} height={1097} sizes="(min-width: 768px) 50vw, 100vw" className="h-auto w-full" priority />
          </div>
        </div>
      </section>

      {story.length > 0 && (
        <section aria-labelledby="story-heading" className="mx-auto max-w-3xl px-4 py-12">
          <h2 id="story-heading" className="text-3xl font-black">Our story</h2>
          {story.map((p, i) => (
            <p key={i} className={`mt-4 whitespace-pre-line text-neutral-800 ${i === 0 ? "text-xl font-medium" : "text-lg"}`}>{p}</p>
          ))}
        </section>
      )}

      {services.length > 0 && (
        <section aria-labelledby="services-heading" className="bg-neutral-50">
          <div className="mx-auto max-w-6xl px-4 py-12">
            <h2 id="services-heading" className="text-3xl font-black">What we do</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {services.map((s) => (
                <li key={s} className="flex items-center gap-3 rounded-xl bg-white p-4 font-semibold shadow-sm ring-1 ring-neutral-200">
                  <CheckCircle2 aria-hidden className="h-5 w-5 shrink-0 text-brand-orange" />{s}
                </li>
              ))}
            </ul>
            <Link href="/moving" className="mt-6 inline-block font-bold text-brand-blue underline">See booking options and prices</Link>
          </div>
        </section>
      )}

      {points.length > 0 && (
        <section aria-labelledby="why-heading" className="mx-auto max-w-6xl px-4 py-12">
          <h2 id="why-heading" className="text-3xl font-black">Why move with us?</h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {points.map((p) => (
              <li key={p.title + p.detail} className="rounded-2xl border-2 border-neutral-200 bg-white p-5">
                {p.title && <p className="text-lg font-black text-brand-blue">{p.title}</p>}
                <p className={`text-neutral-700 ${p.title ? "mt-1" : "font-semibold"}`}>{p.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {(site.aboutMission || site.aboutPromise) && (
        <section className="mx-auto grid max-w-6xl gap-4 px-4 pb-12 md:grid-cols-2">
          {site.aboutMission && (
            <div className="rounded-2xl bg-brand-ink p-6 text-white md:p-8">
              <p className="flex items-center gap-2 font-bold uppercase tracking-wider text-brand-yellow"><Target aria-hidden className="h-5 w-5" />Our mission</p>
              <p className="mt-3 text-lg leading-relaxed text-neutral-100">{site.aboutMission}</p>
            </div>
          )}
          {site.aboutPromise && (
            <div className="rounded-2xl bg-brand-orange p-6 text-white md:p-8">
              <p className="flex items-center gap-2 font-bold uppercase tracking-wider text-brand-ink"><HeartHandshake aria-hidden className="h-5 w-5" />Our promise</p>
              <p className="mt-3 text-2xl font-black leading-snug">{site.aboutPromise}</p>
            </div>
          )}
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 pb-14">
        <div className="rounded-2xl bg-brand-yellow/30 p-6 md:flex md:items-center md:justify-between md:p-8">
          <div>
            <h2 className="text-2xl font-black">Ready to move?</h2>
            <p className="mt-1 text-neutral-700">Get a price online, or call us on <a href={phoneHref(site.phone)} className="whitespace-nowrap font-semibold text-brand-blue underline">{site.phone}</a>.</p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 md:mt-0">
            <Link href="/moving" className="rounded-full bg-brand-blue px-6 py-3 font-bold text-white">See booking options</Link>
            <Link href="/contact" className="rounded-full border-2 border-brand-blue px-6 py-3 font-bold text-brand-blue">Contact us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
