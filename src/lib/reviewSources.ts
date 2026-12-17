export const REVIEW_SOURCES = ["Google", "Facebook", "Wise Move", "Email", "In person", "Other"] as const;

/** Public profile pages where a review can be checked at its source. */
export const REVIEW_SOURCE_LINKS: Record<string, string> = {
  "Wise Move": "https://www.wisemove.co.nz/c/sweet-as-mover/47358",
};
