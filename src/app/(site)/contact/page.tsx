import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata: Metadata = { title: "Contact us", description: "Call, email or send Sweet as Mover a message. Local Christchurch movers." };

export default async function ContactPage() {
  const site = await getSite();
  const map = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.address)}`;
  const card = "flex items-start gap-4 rounded-2xl border-2 border-neutral-200 bg-white p-5";
  const icon = "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue";
  return (
    <>
      <section className="bg-brand-blue text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <p className="font-bold uppercase tracking-wider text-brand-yellow">Contact us</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">Let&rsquo;s talk about your move</h1>
          <p className="mt-3 max-w-2xl text-lg text-blue-50">{site.contactIntro}</p>
        </div>
      </section>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-5">
        <div className="space-y-4 md:col-span-2">
          <a href={phoneHref(site.phone)} className={`${card} hover:border-brand-blue`}>
            <span className={icon}><Phone aria-hidden className="h-5 w-5" /></span>
            <span><span className="block text-sm font-semibold text-neutral-500">Call or text</span><span className="text-xl font-black text-brand-blue">{site.phone}</span></span>
          </a>
          <a href={`mailto:${site.email}`} className={`${card} hover:border-brand-blue`}>
            <span className={icon}><Mail aria-hidden className="h-5 w-5" /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold text-neutral-500">Email</span><span className="break-all text-lg font-bold text-brand-blue">{site.email}</span></span>
          </a>
          <a href={map} target="_blank" rel="noreferrer" className={`${card} hover:border-brand-blue`}>
            <span className={icon}><MapPin aria-hidden className="h-5 w-5" /></span>
            <span><span className="block text-sm font-semibold text-neutral-500">Find us</span><span className="text-lg font-bold">{site.address}</span><span className="block text-sm text-brand-blue underline">Open in Google Maps</span></span>
          </a>
          {site.hours && (
            <div className={card}>
              <span className={icon}><Clock aria-hidden className="h-5 w-5" /></span>
              <span><span className="block text-sm font-semibold text-neutral-500">Opening hours</span><span className="whitespace-pre-line text-lg font-bold">{site.hours}</span></span>
            </div>
          )}
          <div className="rounded-2xl bg-brand-yellow/30 p-5">
            <p className="font-black">Want a price straight away?</p>
            <p className="mt-1 text-neutral-700">Most moves can be priced and booked online in a few minutes.</p>
            <Link href="/moving" className="mt-3 inline-block rounded-full bg-brand-blue px-5 py-2.5 font-bold text-white">See booking options</Link>
          </div>
        </div>
        <section aria-labelledby="form-heading" className="rounded-2xl border-2 border-neutral-200 bg-white p-5 md:col-span-3 md:p-8">
          <h2 id="form-heading" className="text-2xl font-black">Send us a message</h2>
          <p className="mb-5 mt-1 text-neutral-600">We&rsquo;ll reply by email or phone.</p>
          <ContactForm />
        </section>
      </div>
    </>
  );
}
