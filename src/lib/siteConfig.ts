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
  aboutPoints: string; // one point per line
};

export const DEFAULT_SITE: SiteConfig = {
  phone: "021 049 0731",
  email: "info@sweetasmover.co.nz",
  address: "25/12 Symes Road, Wigram, Christchurch",
  hours: "",
  heroHeading: "Moving day,",
  heroHighlight: "sweet as.",
  heroIntro: "Christchurch movers you can book in minutes. Pick how you'd like to book below.",
  footerTagline: "Friendly Christchurch movers. Truck and movers included.",
  contactIntro: "Questions about a move? Give us a call or flick us an email.",
  announcement: "",
  aboutHeading: "About Sweet as Mover",
  aboutIntro: "We're a local moving company based in Wigram, Christchurch. We help people move homes, flats and single items around Christchurch.",
  aboutStory: "",
  aboutPoints: [
    "Truck and movers included with every move",
    "Three ways to book: fixed price, hourly, or helpers only",
    "See your price as you go, before you book",
    "Local team based in Wigram, Christchurch",
  ].join("\n"),
};

/** Fields where line breaks matter. */
export const MULTILINE: (keyof SiteConfig)[] = ["hours", "aboutStory", "aboutPoints"];

export const SITE_LIMITS: Record<keyof SiteConfig, number> = {
  phone: 30, email: 120, address: 200, hours: 300, heroHeading: 80, heroHighlight: 40,
  heroIntro: 300, footerTagline: 200, contactIntro: 300, announcement: 200,
  aboutHeading: 80, aboutIntro: 400, aboutStory: 3000, aboutPoints: 800,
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
