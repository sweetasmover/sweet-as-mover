import type { Metadata } from "next";
import { Suspense } from "react";
import { ExternalLink, Star, Trash2 } from "lucide-react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { Card, EmptyState, PageHeader, PageSkeleton, btn } from "@/components/admin/ui";
import { AddReviewForm } from "./AddReviewForm";
import { deleteReview, toggleReview } from "./actions";

export const metadata: Metadata = { title: "Reviews", robots: { index: false } };

async function List() {
  await requireOffice();
  const sb = await userClient();
  const { data } = await sb.from("customer_reviews").select("*").order("created_at", { ascending: false });
  if (!data?.length) return <EmptyState icon={Star} title="No reviews yet">Copy real reviews from Google or Facebook, or ones customers sent you, using the form.</EmptyState>;
  return (
    <ul className="divide-y divide-slate-100">
      {data.map((r) => (
        <li key={r.id} className="py-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold">{r.author_name}{r.suburb ? `, ${r.suburb}` : ""} <span className="text-brand-orange">{"★".repeat(r.rating)}</span>
                {!r.published && <span className="ml-2 rounded-md bg-slate-100 px-1.5 py-0.5 text-xs text-slate-600">Hidden</span>}</p>
              <p className="text-xs text-slate-500">{r.source}{r.review_date ? ` · ${r.review_date}` : ""}</p>
            </div>
            <div className="flex gap-2">
              <form action={toggleReview}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="published" value={String(!r.published)} /><button className={btn.secondary}>{r.published ? "Hide" : "Show"}</button></form>
              <form action={deleteReview}><input type="hidden" name="id" value={r.id} /><button className={btn.danger} aria-label="Delete review"><Trash2 aria-hidden className="h-4 w-4" /></button></form>
            </div>
          </div>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-700">{r.body}</p>
        </li>
      ))}
    </ul>
  );
}

export default function ReviewsAdminPage() {
  return (
    <>
      <PageHeader title="Customer reviews" subtitle="Real reviews only. They show on the Reviews page of your website."
        actions={<a href="/reviews" target="_blank" rel="noreferrer" className={btn.secondary}><ExternalLink aria-hidden className="h-4 w-4" />View page</a>} />
      <div className="grid gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        <Card title="Add a review"><AddReviewForm /></Card>
        <Card title="Your reviews"><Suspense fallback={<PageSkeleton />}><List /></Suspense></Card>
      </div>
    </>
  );
}
