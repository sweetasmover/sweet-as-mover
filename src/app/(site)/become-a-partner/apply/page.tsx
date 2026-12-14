import type { Metadata } from "next";
import Link from "next/link";
import { ApplyForm } from "./ApplyForm";

export const metadata: Metadata = { title: "Apply to become a Moving Partner" };

export default function ApplyPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/become-a-partner" className="text-sm font-semibold text-brand-blue underline">← Moving Partner programme</Link>
      <h1 className="mt-3 text-3xl font-black md:text-4xl">Apply to become a Moving Partner</h1>
      <p className="mt-2 text-lg text-neutral-700">Applying is free. It takes about ten minutes and you can review everything before you submit.</p>
      <div className="mt-8"><ApplyForm /></div>
    </div>
  );
}
