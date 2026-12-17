import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareHeart, Star } from "lucide-react";
import { getSite } from "@/lib/getSite";
import { averageRating, getReviews } from "@/lib/getReviews";
import { formatNZDate } from "@/lib/dates";
import { REVIEW_SOURCE_LINKS } from "@/lib/reviewSources";

export const metadata: Metadata = { title: "Customer reviews", description: "What customers say about moving with Sweet as Mover in Christchurch." };

function Stars({ n, size = "h-5 w-5" }: { n: number; size?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} aria-hidden className={`${size} ${i <= Math.round(n) ? "fill-brand-yellow text-brand-yellow" : "text-neutral-300"}`} />)}
    </span>
  );
}

export default async function ReviewsPage() {
  const [site, reviews] = await Promise.all([getSite(), getReviews()]);
  const avg = averageRating(reviews);
  const leave = site.googleReviewUrl && (
    <a href={site.googleReviewUrl} target="_blank" rel="noreferrer" className="inline-block rounded-full bg-brand-orange px-6 py-3 font-bold text-white">Leave us a review on Google</a>
  );
  return (
    <>
      <section className="bg-brand-blue text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <p className="font-bold uppercase tracking-wider text-brand-yellow">Customer reviews</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight md:text-5xl">What our customers say</h1>
          <p className="mt-3 max-w-2xl text-lg text-blue-50">{site.reviewsIntro}</p>
          {reviews.length > 0 && (
            <p className="mt-5 inline-flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 px-4 py-3">
              <span className="text-3xl font-black">{avg.toFixed(1)}</span><Stars n={avg} size="h-6 w-6" />
              <span className="text-blue-50">from {reviews.length} review{reviews.length === 1 ? "" : "s"}</span>
            </p>
          )}
          {reviews.some((r) => r.source === "Wise Move") && (
            <p className="mt-4 text-sm text-blue-50">
              Reviews marked &ldquo;via Wise Move&rdquo; are copied word for word from{" "}
              <a href={REVIEW_SOURCE_LINKS["Wise Move"]} target="_blank" rel="noreferrer" className="font-bold underline">our Wise Move profile</a>, where you can read them all.
            </p>
          )}
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-10">
        {reviews.length ? (
          <ul className="columns-1 gap-4 md:columns-2 lg:columns-3">
            {reviews.map((r) => (
              <li key={r.id} className="mb-4 break-inside-avoid rounded-2xl border-2 border-neutral-200 bg-white p-5">
                <Stars n={r.rating} />
                <p className="mt-3 whitespace-pre-line text-neutral-800">&ldquo;{r.body}&rdquo;</p>
                <p className="mt-4 font-bold">{r.author_name}{r.suburb && <span className="font-normal text-neutral-500">, {r.suburb}</span>}</p>
                <p className="text-sm text-neutral-500">
                  {r.review_date && <>{formatNZDate(r.review_date)} · </>}
                  {REVIEW_SOURCE_LINKS[r.source]
                    ? <a href={REVIEW_SOURCE_LINKS[r.source]} target="_blank" rel="noreferrer" className="underline">via {r.source}</a>
                    : <>via {r.source}</>}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mx-auto max-w-xl rounded-2xl border-2 border-dashed border-neutral-300 p-8 text-center">
            <MessageSquareHeart aria-hidden className="mx-auto h-10 w-10 text-brand-orange" />
            <h2 className="mt-3 text-2xl font-black">Reviews coming soon</h2>
            <p className="mt-2 text-neutral-700">We&rsquo;re gathering feedback from recent customers. Moved with us? We&rsquo;d love to hear how it went.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">{leave}<Link href="/contact" className="rounded-full border-2 border-brand-blue px-6 py-3 font-bold text-brand-blue">Contact us</Link></div>
          </div>
        )}
        {reviews.length > 0 && (
          <div className="mt-8 rounded-2xl bg-brand-yellow/30 p-6 md:flex md:items-center md:justify-between">
            <div><h2 className="text-2xl font-black">Moved with us?</h2><p className="mt-1 text-neutral-700">We&rsquo;d love to hear how it went.</p></div>
            <div className="mt-4 flex flex-wrap gap-3 md:mt-0">{leave}<Link href="/moving" className="rounded-full bg-brand-blue px-6 py-3 font-bold text-white">Book your move</Link></div>
          </div>
        )}
      </div>
    </>
  );
}
