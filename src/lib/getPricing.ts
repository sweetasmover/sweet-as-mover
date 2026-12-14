import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DEFAULT_PRICING, mergePricing, type PricingConfig } from "./pricingConfig";
import { adminClient, hasServiceKey } from "./supabase/admin";

/** Latest saved price settings (cached; refreshed when the office saves new rates). */
export async function getPricing(): Promise<PricingConfig & { versionId: number | null }> {
  "use cache";
  cacheTag("pricing");
  cacheLife("hours");
  if (!hasServiceKey()) return { ...DEFAULT_PRICING, versionId: null };
  const { data } = await adminClient().from("price_settings").select("id, settings").order("id", { ascending: false }).limit(1).maybeSingle();
  return { ...mergePricing(data?.settings), versionId: data?.id ?? null };
}
