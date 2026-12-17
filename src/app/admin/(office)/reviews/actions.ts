"use server";
import { revalidatePath, updateTag } from "next/cache";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { REVIEW_SOURCES } from "@/lib/reviewSources";

export type ReviewState = { ok?: string; error?: string };
const SOURCES = REVIEW_SOURCES;

export async function addReview(_: ReviewState, f: FormData): Promise<ReviewState> {
  const me = await requireOffice();
  const parsed = z.object({
    author_name: z.string().trim().min(1).max(80),
    suburb: z.string().trim().max(80).transform((s) => s || null),
    rating: z.coerce.number().int().min(1).max(5),
    body: z.string().trim().min(1).max(2000),
    review_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).transform((s) => s || null),
    source: z.enum(SOURCES),
  }).safeParse(Object.fromEntries(f));
  if (!parsed.success) return { error: "Please fill in the name, rating and review text." };
  if (f.get("confirm") !== "on") return { error: "Please confirm this is a real review from a customer." };
  const sb = await userClient();
  const { error } = await sb.from("customer_reviews").insert({ ...parsed.data, created_by: me.userId });
  if (error) return { error: "Couldn't save the review. Please try again." };
  updateTag("reviews");
  revalidatePath("/admin/reviews");
  return { ok: `Review from ${parsed.data.author_name} added to the website.` };
}

export async function toggleReview(f: FormData) {
  await requireOffice();
  const id = z.string().uuid().parse(f.get("id"));
  const sb = await userClient();
  await sb.from("customer_reviews").update({ published: f.get("published") === "true" }).eq("id", id);
  updateTag("reviews");
  revalidatePath("/admin/reviews");
}

export async function deleteReview(f: FormData) {
  await requireOffice();
  const id = z.string().uuid().parse(f.get("id"));
  const sb = await userClient();
  await sb.from("customer_reviews").delete().eq("id", id);
  updateTag("reviews");
  revalidatePath("/admin/reviews");
}
