"use client";
import { useActionState, useEffect, useState } from "react";
import { answerQuote, markViewed, type AnswerState } from "./actions";

export function Viewed({ token }: { token: string }) {
  useEffect(() => { void markViewed(token).catch(() => {}); }, [token]);
  return null;
}
export function AnswerForm({ token, name, price, option }: { token: string; name: string; price: string; option: string }) {
  const [state, action, pending] = useActionState<AnswerState, FormData>(answerQuote, {});
  const [no, setNo] = useState(false);
  const box = "mt-1 block w-full rounded-xl border-2 border-neutral-300 px-4 py-3 text-base focus:border-brand-blue";
  return (
    <section id="answer" className="scroll-mt-24 rounded-2xl border-2 border-brand-orange bg-white p-5">
      <h2 className="text-lg font-black">{no ? "Decline this quotation" : `Accept ${option || "this quotation"}`}</h2>
      <form action={action} className="mt-3 space-y-4">
        <input type="hidden" name="token" value={token} />
        {!no ? <>
          <label className="block font-semibold">Your full name<input name="name" required defaultValue={name} maxLength={120} autoComplete="name" className={box} /></label>
          <label className="flex min-h-11 cursor-pointer items-start gap-3"><input type="checkbox" name="terms" required className="mt-1 h-6 w-6 shrink-0 accent-brand-blue" /><span>I accept this quotation of <strong>{price}</strong> including GST and agree to the <a href="/terms" target="_blank" className="font-semibold text-brand-blue underline">terms and conditions</a>.</span></label>
        </> : <label className="block font-semibold">Is there anything we could change? <span className="font-normal text-neutral-500">(optional)</span><textarea name="note" rows={3} maxLength={1000} className={box} /></label>}
        {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 font-semibold text-red-800">{state.error}</p>}
        <button name="answer" value={no ? "decline" : "accept"} disabled={pending} className={`w-full rounded-full px-6 py-4 text-lg font-black disabled:opacity-60 ${no ? "border-2 border-neutral-400" : "bg-brand-orange text-brand-ink hover:bg-brand-yellow"}`}>{pending ? "Sending…" : no ? "Decline quotation" : "Accept quotation"}</button>
        <button type="button" onClick={() => setNo(!no)} className="w-full text-center font-semibold text-brand-blue underline">{no ? "Go back" : "No thanks, decline"}</button>
      </form>
    </section>
  );
}
