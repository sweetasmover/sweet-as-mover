import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { hasSupabase, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabase/env";

export type Review = { id: string; author_name: string; suburb: string | null; rating: number; body: string; review_date: string | null; source: string };

/** Published customer reviews, newest first (cached; refreshed when the office changes reviews). */
export async function getReviews(): Promise<Review[]> {
  "use cache";
  cacheTag("reviews");
  cacheLife("hours");
  if (!hasSupabase()) return [];
  try {
    const sb = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { persistSession: false } });
    const { data } = await sb.from("customer_reviews").select("id, author_name, suburb, rating, body, review_date, source")
      .eq("published", true).order("review_date", { ascending: false, nullsFirst: false }).order("created_at", { ascending: false }).limit(200);
    return (data ?? []) as Review[];
  } catch {
    return [];
  }
}

export const averageRating = (r: Review[]) => (r.length ? Math.round((r.reduce((t, x) => t + x.rating, 0) / r.length) * 10) / 10 : 0);
