import type { Metadata } from "next";
import Link from "next/link";
import { contact } from "@/lib/settings";

export const metadata: Metadata = { title: "Contact us" };

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-3xl font-black">Contact us</h1>
      <p className="mt-2 text-neutral-700">Questions about a move? Give us a call or flick us an email.</p>
      <dl className="mt-8 space-y-4 text-lg">
        <div><dt className="font-semibold">Phone</dt><dd><a className="text-brand-blue underline" href={contact.phoneHref}>{contact.phoneDisplay}</a></dd></div>
        <div><dt className="font-semibold">Email</dt><dd><a className="text-brand-blue underline" href={`mailto:${contact.email}`}>{contact.email}</a></dd></div>
        <div><dt className="font-semibold">Address</dt><dd>{contact.address}</dd></div>
      </dl>
      <Link href="/moving" className="mt-10 inline-block rounded-full bg-brand-blue px-6 py-3 font-bold text-white">See booking options</Link>
    </section>
  );
}
