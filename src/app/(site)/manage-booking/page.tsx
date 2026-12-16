import type { Metadata } from "next";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Manage my booking" };

export default async function ManageBookingPage() {
  const site = await getSite();
  return (
    <section className="mx-auto max-w-2xl px-4 py-16 text-center">
      <h1 className="text-3xl font-black">Manage my booking</h1>
      <p className="mt-4 text-lg text-neutral-700">To check, change or cancel a booking, call or email us. Have your reference ready: it starts with SAM.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <a href={phoneHref(site.phone)} className="rounded-full bg-brand-blue px-6 py-3 font-bold text-white">Call {site.phone}</a>
        <a href={`mailto:${site.email}?subject=My%20booking`} className="rounded-full border-2 border-brand-blue px-6 py-3 font-bold text-brand-blue">Email us</a>
      </div>
    </section>
  );
}
