"use client";
import { useActionState } from "react";
import { Plus } from "lucide-react";
import { btn, field } from "@/components/admin/ui";
import { addReview, type ReviewState } from "./actions";
import { REVIEW_SOURCES } from "@/lib/reviewSources";

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm"><span className="font-medium text-slate-800">{label}</span><span className="mt-1 block">{children}</span></label>;
}

export function AddReviewForm() {
  const [state, action, pending] = useActionState<ReviewState, FormData>(addReview, {});
  return (
    <form action={action} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <L label="Customer name (as they'd like it shown)"><input name="author_name" required maxLength={80} placeholder="Sarah M." className={field} /></L>
        <L label="Suburb (optional)"><input name="suburb" maxLength={80} placeholder="Halswell" className={field} /></L>
        <L label="Stars"><select name="rating" defaultValue="5" className={field}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)} ({n})</option>)}</select></L>
        <L label="Where it came from"><select name="source" defaultValue="Google" className={field}>{REVIEW_SOURCES.map((s) => <option key={s}>{s}</option>)}</select></L>
        <L label="Date of review (optional)"><input type="date" name="review_date" className={field} /></L>
      </div>
      <L label="Review text (their words)"><textarea name="body" required rows={4} maxLength={2000} className={field} /></L>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" name="confirm" className="mt-0.5 h-4 w-4 accent-brand-blue" />
        <span>This is a real review from a customer, and they&apos;re happy for it to be shown on our website.</span></label>
      {state.error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-800">{state.error}</p>}
      {state.ok && <p role="status" className="rounded-lg bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-800">{state.ok}</p>}
      <button disabled={pending} className={btn.primary}><Plus aria-hidden className="h-4 w-4" />{pending ? "Adding…" : "Add review"}</button>
    </form>
  );
}
