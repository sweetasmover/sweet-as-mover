import { Star } from "lucide-react";
import type { Review } from "@/lib/getReviews";
import { formatNZDate } from "@/lib/dates";
import { REVIEW_SOURCE_LINKS } from "@/lib/reviewSources";

/** Wise Move's wording for a rating with no written comment. */
export const NO_COMMENT = "Positive feedback received, but no comments left.";
export const hasComment = (r: Review) => r.body.trim() !== NO_COMMENT;

export function Stars({ n, size = "h-5 w-5" }: { n: number; size?: string }) {
  return (
    <span className="inline-flex" role="img" aria-label={`${n} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => <Star key={i} aria-hidden className={`${size} ${i <= Math.round(n) ? "fill-brand-yellow text-brand-yellow" : "text-neutral-300"}`} />)}
    </span>
  );
}

/** The review's own score: "9.5/10" as the source gave it, or stars. */
export function ReviewScore({ r }: { r: Review }) {
  if (r.score != null && r.score_out_of) {
    const s = Number(r.score);
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue px-3 py-1 text-sm font-black text-white" aria-label={`Scored ${s} out of ${r.score_out_of}`}>
        <Star aria-hidden className="h-4 w-4 fill-brand-yellow text-brand-yellow" />{s % 1 ? s.toFixed(1) : s}/{r.score_out_of}
      </span>
    );
  }
  return <Stars n={r.rating} />;
}

export function ReviewCard({ r, clamp = false }: { r: Review; clamp?: boolean }) {
  const link = REVIEW_SOURCE_LINKS[r.source];
  const when = r.date_label ?? (r.review_date ? formatNZDate(r.review_date) : null);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ReviewScore r={r} />
        {r.job && <span className="text-sm text-neutral-500">{r.job}</span>}
      </div>
      {hasComment(r)
        ? <p className={`mt-3 whitespace-pre-line text-neutral-800 ${clamp ? "line-clamp-6" : ""}`}>&ldquo;{r.body}&rdquo;</p>
        : <p className="mt-3 italic text-neutral-500">{r.body}</p>}
      <p className="mt-4 font-bold">{r.author_name}{r.suburb && <span className="font-normal text-neutral-500">, {r.suburb}</span>}</p>
      <p className="text-sm text-neutral-500">
        {when && <>{when} · </>}
        {link ? <a href={link} target="_blank" rel="noreferrer" className="underline">via {r.source}</a> : <>via {r.source}</>}
      </p>
    </>
  );
}
