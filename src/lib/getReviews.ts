import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import wiseMove from "@/data/wise-move-reviews.json";
import { hasSupabase, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabase/env";

export type Review = {
  id: string; author_name: string; suburb: string | null; rating: number; body: string; review_date: string | null; source: string;
  job: string | null; score: number | null; score_out_of: number | null; date_label: string | null;
};

/** Reviews copied word for word from the Wise Move profile (see src/data/wise-move-reviews.json). */
const WISE_MOVE: Review[] = wiseMove.reviews.map((r) => ({
  id: r.id, author_name: r.author_name, suburb: r.suburb, job: r.job, rating: r.rating, score: r.score, score_out_of: r.score_out_of,
  body: r.body, review_date: r.review_date, date_label: r.date_label, source: r.source,
}));

const byNewest = (a: Review, b: Review) => (b.review_date ?? "").localeCompare(a.review_date ?? "");

/** Published customer reviews plus the Wise Move ones, newest first. */
export async function getReviews(): Promise<Review[]> {
  return [...(await getDbReviews()), ...WISE_MOVE].sort(byNewest);
}

/** Reviews the office adds in SAM Office (cached; refreshed when the office changes reviews). */
async function getDbReviews(): Promise<Review[]> {
  "use cache";
  cacheTag("reviews");
  cacheLife("hours");
  if (!hasSupabase()) return [];
  try {
    const sb = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { persistSession: false } });
    const { data } = await sb.from("customer_reviews").select("id, author_name, suburb, rating, body, review_date, source, job, score, score_out_of, date_label")
      .eq("published", true).order("review_date", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(500);
    return (data ?? []) as Review[];
  } catch {
    return [];
  }
}

/** Average star rating of reviews that use stars (reviews kept on another scale, like Wise Move's /10, are left out). */
export const averageRating = (all: Review[]) => { const r = all.filter((x) => x.score == null); return (r.length ? Math.round((r.reduce((t, x) => t + x.rating, 0) / r.length) * 10) / 10 : 0); };

/** Average of the original scores for one review source that scores out of 10 (e.g. Wise Move). */
export function averageScore(all: Review[], source: string) {
  const r = all.filter((x) => x.source === source && x.score != null && x.score_out_of === 10);
  return { count: r.length, avg: r.length ? Math.round((r.reduce((t, x) => t + Number(x.score), 0) / r.length) * 10) / 10 : 0 };
}
