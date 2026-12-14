"use server";
import { updateTag } from "next/cache";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { DEFAULT_SITE, MULTILINE, SITE_LIMITS, isValidEmail, isValidPhone, type SiteConfig } from "@/lib/siteConfig";

export type SaveState = { ok?: boolean; error?: string };

/** Saves a NEW version of the website details. The public site updates straight away. */
export async function saveSite(_: SaveState, f: FormData): Promise<SaveState> {
  const me = await requireOffice();
  if (!["owner", "admin"].includes(me.role)) return { error: "Only the owner or an admin can change the website." };
  const cfg = { ...DEFAULT_SITE };
  for (const k of Object.keys(DEFAULT_SITE) as (keyof SiteConfig)[]) {
    const raw = String(f.get(k) ?? "").replace(/\r\n?/g, "\n");
    const v = MULTILINE.includes(k)
      ? raw.split("\n").map((l) => l.replace(/[ \t]+/g, " ").trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim()
      : raw.replace(/\s+/g, " ").trim();
    if (v.length > SITE_LIMITS[k]) return { error: `That text is too long (max ${SITE_LIMITS[k]} characters).` };
    cfg[k] = v;
  }
  if (!isValidPhone(cfg.phone)) return { error: "Please enter a valid phone number." };
  if (!isValidEmail(cfg.email)) return { error: "Please enter a valid email address." };
  if (cfg.googleReviewUrl && !/^https:\/\/\S+$/.test(cfg.googleReviewUrl)) return { error: "The Google review link should start with https://" };
  for (const k of ["address", "heroHeading", "heroIntro", "footerTagline", "contactIntro", "aboutHeading", "aboutIntro"] as const) {
    if (!cfg[k]) return { error: "Please fill in every box except the ones marked optional." };
  }
  const note = String(f.get("note") ?? "").trim().slice(0, 300);
  const sb = await userClient();
  const { error } = await sb.from("site_settings").insert({ settings: cfg, note: note || null, created_by: me.userId });
  if (error) return { error: "Couldn't save. Check you have owner or admin access." };
  updateTag("site");
  return { ok: true };
}
