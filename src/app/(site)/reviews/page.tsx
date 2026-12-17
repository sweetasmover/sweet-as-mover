import type { Metadata } from "next";
import Link from "next/link";
import { MessageSquareHeart, Star } from "lucide-react";
import { getSite } from "@/lib/getSite";
import { averageRating, averageScore, getReviews } from "@/lib/getReviews";
import { REVIEW_SOURCE_LINKS } from "@/lib/reviewSources";
import { ReviewCard, Stars, hasComment } from "@/components/ReviewCard";

export const metadata: Metadata = { title: "Customer reviews", description: "What customers say about moving with Sweet as Mover in Christchurch." };

export default async function ReviewsPage() {
  const [site, reviews] = await Promise.all([getSite(), getReviews()]);
  const starReviews = reviews.filter((r) => r.score == null);
  const avg = averageRating(reviews);
  const wm = averageScore(reviews, "Wise Move");
  const written = reviews.filter(hasComment);
  const ratingOnly = reviews.length - written.length;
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
          <div className="mt-5 flex flex-wrap gap-3">
            {wm.count > 0 && (
              <a href={REVIEW_SOURCE_LINKS["Wise Move"]} target="_blank" rel="noreferrer" className="inline-flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 px-4 py-3 hover:bg-white/15">
                <Star aria-hidden className="h-6 w-6 fill-brand-yellow text-brand-yellow" />
                <span className="text-3xl font-black">{wm.avg.toFixed(1)}<span className="text-lg font-bold text-blue-100">/10</span></span>
                <span className="text-blue-50">from {wm.count} review{wm.count === 1 ? "" : "s"} on <span className="font-bold underline">Wise Move</span></span>
              </a>
            )}
            {starReviews.length > 0 && (
              <p className="inline-flex flex-wrap items-center gap-3 rounded-2xl bg-white/10 px-4 py-3">
                <span className="text-3xl font-black">{avg.toFixed(1)}</span><Stars n={avg} size="h-6 w-6" />
                <span className="text-blue-50">from {starReviews.length} other review{starReviews.length === 1 ? "" : "s"}</span>
              </p>
            )}
          </div>
          {wm.count > 0 && (
            <p className="mt-4 max-w-3xl text-sm text-blue-50">
              Reviews marked &ldquo;via Wise Move&rdquo; are copied word for word from{" "}
              <a href={REVIEW_SOURCE_LINKS["Wise Move"]} target="_blank" rel="noreferrer" className="font-bold underline">our Wise Move profile</a>, with the score out of 10 the customer gave.
              Wise Move shows how long ago each review was left, so dates here are approximate.
            </p>
          )}
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-4 py-10">
        {reviews.length ? (
          <>
            <ul className="columns-1 gap-4 md:columns-2 lg:columns-3">
              {written.map((r) => (
                <li key={r.id} className="mb-4 break-inside-avoid rounded-2xl border-2 border-neutral-200 bg-white p-5"><ReviewCard r={r} /></li>
              ))}
            </ul>
            {ratingOnly > 0 && (
              <details className="mt-4 rounded-2xl border-2 border-neutral-200 bg-white p-5">
                <summary className="cursor-pointer font-bold">
                  Plus {ratingOnly} rating{ratingOnly === 1 ? "" : "s"} left without a written comment
                </summary>
                <ul className="mt-4 columns-1 gap-4 md:columns-2 lg:columns-3">
                  {reviews.filter((r) => !hasComment(r)).map((r) => (
                    <li key={r.id} className="mb-4 break-inside-avoid rounded-xl bg-neutral-50 p-4"><ReviewCard r={r} /></li>
                  ))}
                </ul>
              </details>
            )}
          </>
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
