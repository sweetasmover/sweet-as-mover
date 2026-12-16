import type { Metadata } from "next";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Privacy", description: "How Sweet as Mover collects, uses and looks after your personal information." };

const h2 = "mt-8 text-xl font-black";
const ul = "mt-2 list-disc space-y-1 pl-5";

export default async function PrivacyPage() {
  const site = await getSite();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 text-neutral-800">
      <h1 className="text-4xl font-black text-brand-ink">Privacy</h1>
      <p className="mt-4 text-lg">This page explains what Sweet as Mover collects when you use this website, why, and how to see or correct it.</p>

      <h2 className={h2}>What we collect</h2>
      <ul className={ul}>
        <li>Your name, phone number and email address.</li>
        <li>Move details: addresses, access notes, dates, the items you list and any notes you add.</li>
        <li>Messages you send through the Contact form.</li>
        <li>If you apply to be a Moving Partner: your business, vehicle and contact details, and any documents you upload.</li>
      </ul>
      <p className="mt-2">Giving us this is your choice, but we can&apos;t quote or book a move without the required details.</p>

      <h2 className={h2}>Why we collect it</h2>
      <ul className={ul}>
        <li>To prepare your quote, arrange and carry out your move, and contact you about it.</li>
        <li>To answer your questions.</li>
        <li>To keep business records, including those required by law.</li>
      </ul>

      <h2 className={h2}>Who can see it</h2>
      <ul className={ul}>
        <li>Our office and the crew doing your job.</li>
        <li>A Moving Partner, if one carries out your move for us. They get what they need to do the job.</li>
        <li>The companies that run our systems: Supabase (database), Vercel (website hosting), Google (email, calendar and address suggestions) and Xero (invoices). They may store or handle information outside New Zealand, including in Australia and the United States.</li>
        <li>Anyone the law requires us to give it to.</li>
      </ul>

      <h2 className={h2}>On your device</h2>
      <p className="mt-2">The booking forms save what you&apos;ve typed in your own browser so you don&apos;t lose it. Clearing your browser&apos;s site data removes it.</p>

      <h2 className={h2}>How long we keep it</h2>
      <p className="mt-2">We keep information only for as long as we need it for your move, our business records or the law.</p>

      <h2 className={h2}>See or correct your information</h2>
      <p className="mt-2">
        You can ask for a copy of the information we hold about you, or ask us to correct it. Email{" "}
        <a className="font-semibold text-brand-blue underline" href={`mailto:${site.email}`}>{site.email}</a>, call{" "}
        <a className="font-semibold text-brand-blue underline" href={phoneHref(site.phone)}>{site.phone}</a>, or write to Sweet as Mover, {site.address}.
      </p>
      <p className="mt-2">
        If you&apos;re not happy with how we handle it, you can contact the{" "}
        <a className="font-semibold text-brand-blue underline" href="https://www.privacy.org.nz" target="_blank" rel="noreferrer">Office of the Privacy Commissioner</a>.
      </p>
      <p className="mt-8 text-sm text-neutral-500">Last updated December 2026</p>
    </article>
  );
}
