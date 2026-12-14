import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Contact us" };

export default async function ContactPage() {
  const site = await getSite();
  return (
    <section className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-black">Contact us</h1>
      <p className="mt-2 text-neutral-700">{site.contactIntro}</p>
      <dl className="mt-8 space-y-4 text-lg">
        <div><dt className="font-semibold">Phone</dt><dd><a className="text-brand-blue underline" href={phoneHref(site.phone)}>{site.phone}</a></dd></div>
        <div><dt className="font-semibold">Email</dt><dd><a className="text-brand-blue underline" href={`mailto:${site.email}`}>{site.email}</a></dd></div>
        <div><dt className="font-semibold">Address</dt><dd>{site.address}</dd></div>
        {site.hours && <div><dt className="font-semibold">Opening hours</dt><dd className="whitespace-pre-line">{site.hours}</dd></div>}
      </dl>
      <Link href="/moving" className="mt-10 inline-block rounded-full bg-brand-blue px-6 py-3 font-bold text-white">See booking options</Link>
    </section>
  );
}
