import type { Metadata } from "next";
import Link from "next/link";
import { getSite } from "@/lib/getSite";
import { phoneHref } from "@/lib/siteConfig";

export const metadata: Metadata = { title: "Privacy", description: "How Sweet as Mover collects, uses and looks after your personal information." };

const h2 = "mt-8 text-xl font-black text-brand-ink";
const p = "mt-2";
const ul = "mt-2 list-disc space-y-1 pl-5";
const a = "font-semibold text-brand-blue underline";

export default async function PrivacyPage() {
  const site = await getSite();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 text-neutral-800">
      <h1 className="text-4xl font-black text-brand-ink">Privacy</h1>
      <p className="mt-4 text-lg">
        Sweet as Boba Limited, trading as Sweet as Mover (&quot;we&quot;, &quot;us&quot;), respects your privacy and follows the Privacy Act
        2020. This page explains what personal information we collect, why, who we share it with, and how you can see or correct it.
      </p>

      <h2 className={h2}>What we collect</h2>
      <ul className={ul}>
        <li>Your name, phone number and email address, and the details of anyone you nominate to act for you on moving day.</li>
        <li>Move details: addresses, access notes, dates, your inventory and box counts, and any notes you add.</li>
        <li>Photos of items and property condition taken before, during or after a move, to plan the job and record its condition.</li>
        <li>Quotes, invoices, payment records and any claims or complaints.</li>
        <li>Messages you send us through the website, by email, text or a booking platform.</li>
        <li>If you apply to be a Moving Partner: your business, vehicle and contact details, and any documents you upload.</li>
      </ul>
      <p className={p}>
        We collect this mostly from you. If you book through a platform such as Wise Move, or Work and Income or an employer arranges your move,
        we receive your details from them. Giving us information is your choice, but we can&apos;t quote or carry out a move without the
        details we need.
      </p>
      <p className={p}>
        We don&apos;t store full card numbers. Card payments, when available, are handled by our payment provider.
      </p>

      <h2 className={h2}>Why we collect it</h2>
      <ul className={ul}>
        <li>To prepare your quote, plan and carry out your move, and keep you updated about it.</li>
        <li>To invoice you and take payments.</li>
        <li>To record the condition of goods and handle any claim, complaint or dispute.</li>
        <li>To answer your questions and improve our service.</li>
        <li>To keep business and tax records, and to meet other legal requirements.</li>
      </ul>
      <p className={p}>
        We only use your information for these purposes or ones directly related to them. We don&apos;t sell your information, and we
        won&apos;t send you marketing unless you&apos;ve agreed to it.
      </p>

      <h2 className={h2}>Who we share it with</h2>
      <ul className={ul}>
        <li>Our office and the crew doing your job.</li>
        <li>A Moving Partner (subcontractor), if one carries out all or part of your move. They receive only what they need for the job.</li>
        <li>Storage providers, ferry operators, insurers and payment providers, where needed for your job or a claim.</li>
        <li>The booking platform or funder that arranged your move, about that booking.</li>
        <li>
          The companies that run our systems: Supabase (database), Vercel (website hosting), Google (email, calendar and address suggestions)
          and Xero (invoices). They may store or process information outside New Zealand, including in Australia and the United States. We choose
          providers we reasonably believe protect information in a way comparable to New Zealand&apos;s privacy law.
        </li>
        <li>Debt collectors, if an undisputed invoice remains unpaid after written notice (see our <Link className={a} href="/terms#we-cancel">terms</Link>).</li>
        <li>Anyone the law requires or allows us to give it to, such as the Police or a court.</li>
      </ul>

      <h2 className={h2}>On your device</h2>
      <p className={p}>
        The booking forms save what you&apos;ve typed in your own browser so you don&apos;t lose it. Clearing your browser&apos;s site data removes
        it. Staff sign-in uses a cookie that is needed for the office system to work. We don&apos;t use advertising cookies.
      </p>

      <h2 className={h2}>How we protect it</h2>
      <p className={p}>
        We store information in secure, access-controlled systems and limit access to the people who need it. If a privacy breach is likely to
        cause someone serious harm, we will notify the people affected and the Privacy Commissioner, as the law requires.
      </p>

      <h2 className={h2}>How long we keep it</h2>
      <p className={p}>
        We keep information only for as long as we need it for your move, any claim, our business records or the law. Tax and accounting
        records are kept for at least seven years, as required. After that, we delete or anonymise it.
      </p>

      <h2 className={h2}>See or correct your information</h2>
      <p className={p}>
        You can ask for a copy of the personal information we hold about you, or ask us to correct it. Email{" "}
        <a className={a} href={`mailto:${site.email}`}>{site.email}</a>, call{" "}
        <a className={a} href={phoneHref(site.phone)}>{site.phone}</a>, or write to Sweet as Mover, {site.address}. We will reply within 20
        working days. We may need to confirm your identity first. If we don&apos;t agree to a correction, you can ask us to attach a statement
        of the correction you asked for.
      </p>
      <p className={p}>
        If you&apos;re not happy with how we handle your information, please tell us first so we can try to put it right. You can also complain
        to the{" "}
        <a className={a} href="https://www.privacy.org.nz" target="_blank" rel="noreferrer">Office of the Privacy Commissioner</a>.
      </p>
      <p className="mt-8 text-sm text-neutral-500">Last updated 17 December 2026</p>
    </article>
  );
}
