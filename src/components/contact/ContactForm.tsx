"use client";
import { startTransition, useActionState, useEffect, useRef } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { sendContact, type ContactState } from "@/app/actions/sendContact";
import { CONTACT_TOPICS } from "@/lib/contact";

const input = "mt-1 block w-full rounded-xl border-2 border-neutral-300 bg-white px-4 py-3 text-base focus:border-brand-blue focus:outline-none";

export function ContactForm({ defaultTopic = "general" }: { defaultTopic?: string }) {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendContact, {});
  // How long the visitor spent on the form (bots submit instantly).
  const shownAt = useRef(0);
  useEffect(() => { shownAt.current = Date.now(); }, []);
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); // keeps what they typed if something needs fixing
    const fd = new FormData(e.currentTarget);
    fd.set("elapsed", String(shownAt.current ? Date.now() - shownAt.current : 0));
    startTransition(() => action(fd));
  }
  const fe = state.fieldErrors ?? {};

  if (state.ok) {
    return (
      <div role="status" className="rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-6">
        <CheckCircle2 aria-hidden className="h-8 w-8 text-emerald-600" />
        <h3 className="mt-2 text-xl font-black">Thanks, your message has been sent.</h3>
        <p className="mt-1 text-neutral-700">We&rsquo;ll get back to you as soon as we can, usually within one working day. If it&rsquo;s urgent, please give us a call.</p>
      </div>
    );
  }

  const err = (k: string) => fe[k] && <p className="mt-1 text-sm font-semibold text-red-700">{fe[k]}</p>;
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      {/* Hidden from people; bots tend to fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block font-semibold">Name <span className="text-red-700" aria-hidden>*</span>
          <input name="name" required maxLength={120} autoComplete="name" aria-invalid={!!fe.name} className={input} />{err("name")}</label>
        <label className="block font-semibold">Phone <span className="font-normal text-neutral-500">(optional)</span>
          <input name="phone" type="tel" maxLength={40} autoComplete="tel" aria-invalid={!!fe.phone} className={input} />{err("phone")}</label>
      </div>
      <label className="block font-semibold">Email <span className="text-red-700" aria-hidden>*</span>
        <input name="email" type="email" required maxLength={200} autoComplete="email" aria-invalid={!!fe.email} className={input} />{err("email")}</label>
      <label className="block font-semibold">What&rsquo;s it about?
        <select name="topic" defaultValue={defaultTopic} className={input}>
          {CONTACT_TOPICS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select></label>
      <label className="block font-semibold">Message <span className="text-red-700" aria-hidden>*</span>
        <textarea name="message" required rows={6} maxLength={4000} aria-invalid={!!fe.message} className={input}
          placeholder="For a move, tell us the date, the suburbs you're moving from and to, and roughly what's going." />{err("message")}</label>
      {state.error && <p role="alert" className="rounded-xl bg-red-50 p-3 font-semibold text-red-800">{state.error}</p>}
      <button disabled={pending} className="inline-flex items-center gap-2 rounded-full bg-brand-blue px-8 py-3 text-lg font-bold text-white disabled:opacity-60">
        <Send aria-hidden className="h-5 w-5" />{pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
