import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { DEFAULT_SITE, mergeSite, type SiteConfig } from "./siteConfig";
import { hasSupabase, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabase/env";

/** Latest saved website details (cached; refreshed when the office saves Website settings). */
export async function getSite(): Promise<SiteConfig> {
  "use cache";
  cacheTag("site");
  cacheLife("hours");
  if (!hasSupabase()) return DEFAULT_SITE;
  try {
    // site_settings is public content, readable with the publishable key (no service key needed).
    const sb = createClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, { auth: { persistSession: false } });
    const { data } = await sb.from("site_settings").select("settings").order("id", { ascending: false }).limit(1).maybeSingle();
    return mergeSite(data?.settings);
  } catch {
    return DEFAULT_SITE;
  }
}
