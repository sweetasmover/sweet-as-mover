// Website details the owner can edit in the dashboard (Website settings). Defaults match the current site.
export type SiteConfig = {
  phone: string;
  email: string;
  address: string;
  hours: string; // optional opening hours, shown on the contact page when filled in
  heroHeading: string;
  heroHighlight: string; // shown in yellow after the heading
  heroIntro: string;
  footerTagline: string;
  contactIntro: string;
  announcement: string; // optional banner across the top of every page
  aboutHeading: string;
  aboutIntro: string;
  aboutStory: string; // optional; paragraphs separated by a blank line
  aboutPoints: string; // one point per line; "Title – detail" shows the title in bold
  aboutServices: string; // one service per line
  aboutMission: string;
  aboutPromise: string;
  reviewsIntro: string;
  googleReviewUrl: string; // optional "Leave us a review" link
};

export const DEFAULT_SITE: SiteConfig = {
  phone: "021 049 0731",
  email: "info@sweetasmover.co.nz",
  address: "25/12 Symes Road, Wigram, Christchurch",
  hours: "",
  heroHeading: "Moving day,",
  heroHighlight: "sweet as.",
  heroIntro: "Christchurch movers, truck and crew included. Tell us where you're going and see your estimated price online.",
  footerTagline: "Friendly Christchurch movers. Truck and movers included.",
  contactIntro: "Questions about a move? Give us a call or flick us an email.",
  announcement: "",
  aboutHeading: "About Sweet as Mover",
  aboutIntro: "A locally owned and operated moving company in Christchurch, here to make moving easier, more affordable and less stressful.",
  aboutStory: [
    "Sweet as Mover is a locally owned and operated moving company based in Christchurch, New Zealand. It was founded by Christian with a simple goal: to make moving easier, more affordable and less stressful for everyone.",
    "We understand that moving is more than just transporting furniture. It's about helping people start a new chapter in their lives, whether they're moving into their first home, relocating their family or starting fresh in another city.",
    "As a hands-on business owner, Christian is involved in the day-to-day running of the business, from customer enquiries and quotes to coordinating moves and working alongside the team.",
    "Our business is built on honest communication, reliable service, fair pricing and treating every customer's belongings with the same care we would give our own.",
  ].join("\n\n"),
  aboutPoints: [
    "Locally owned and operated – Proudly based in Christchurch.",
    "Transparent pricing – Clear quotes with no unexpected surprises.",
    "Friendly, reliable team – Approachable movers who genuinely care.",
    "Careful handling – Moving blankets, protective wrapping and the right equipment.",
    "Flexible moving solutions – Services tailored to your needs and budget.",
    "Personalised service – Real people you can talk to throughout your move.",
    "Nationwide service – Connecting customers across the North and South Islands.",
  ].join("\n"),
  aboutServices: [
    "Local residential moves", "Long-distance and inter-island moves", "Furniture and single-item deliveries", "Office and commercial relocations",
    "Shared loads and backload services", "Packing and furniture protection", "Loading and unloading help", "WINZ moving quotes",
  ].join("\n"),
  aboutMission: "To make professional moving services accessible, affordable and straightforward for everyday New Zealanders, and to deliver a service our customers feel confident recommending to their friends and family.",
  aboutPromise: "We treat your belongings like our own and your move like it matters. Because it does.",
  reviewsIntro: "Here's what our customers say about moving with Sweet as Mover.",
  googleReviewUrl: "",
};

/** Fields where line breaks matter. */
export const MULTILINE: (keyof SiteConfig)[] = ["hours", "aboutStory", "aboutPoints", "aboutServices"];

export const SITE_LIMITS: Record<keyof SiteConfig, number> = {
  phone: 30, email: 120, address: 200, hours: 300, heroHeading: 80, heroHighlight: 40,
  heroIntro: 300, footerTagline: 200, contactIntro: 300, announcement: 200,
  aboutHeading: 80, aboutIntro: 400, aboutStory: 3000, aboutPoints: 1500, aboutServices: 800, aboutMission: 600, aboutPromise: 300, reviewsIntro: 300, googleReviewUrl: 300,
};

export function mergeSite(raw: unknown): SiteConfig {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const out = { ...DEFAULT_SITE };
  for (const k of Object.keys(DEFAULT_SITE) as (keyof SiteConfig)[]) {
    if (typeof r[k] === "string") out[k] = (r[k] as string).slice(0, SITE_LIMITS[k]);
  }
  return out;
}

/** "021 049 0731" -> "tel:+64210490731". Numbers already starting with + are kept. */
export function phoneHref(phone: string): string {
  const digits = phone.replace(/[^\d+]/g, "");
  if (digits.startsWith("+")) return `tel:${digits}`;
  if (digits.startsWith("0")) return `tel:+64${digits.slice(1)}`;
  return `tel:${digits}`;
}

export const isValidEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
export const isValidPhone = (s: string) => /^\+?[\d\s()-]{6,20}$/.test(s);

/** "Why move with us" points: one per line, "Title – detail" -> { title, detail }. */
export function aboutPoints(site: Pick<SiteConfig, "aboutPoints">): { title: string; detail: string }[] {
  return site.aboutPoints.split("\n").map((l) => l.trim()).filter(Boolean).map((p) => {
    const m = p.match(/^(.{2,60}?)\s+[–—-]\s+(.+)$/);
    return m ? { title: m[1], detail: m[2] } : { title: "", detail: p };
  });
}
