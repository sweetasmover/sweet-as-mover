import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";

export const metadata: Metadata = { title: "Other enquiries" };

export default function EnquiryPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <h1 className="text-3xl font-black md:text-4xl">Other enquiries</h1>
      <p className="mb-6 mt-2 text-lg text-neutral-700">Something that doesn&rsquo;t fit our online booking? Tell us what you need and we&rsquo;ll get back to you.</p>
      <div className="rounded-2xl border-2 border-neutral-200 bg-white p-5 md:p-6"><ContactForm defaultTopic="other" /></div>
    </div>
  );
}
