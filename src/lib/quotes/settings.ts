import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { adminClient, hasServiceKey } from "../supabase/admin";
import { decideCoverage, type Coverage, type Facts, type MoveType } from "./coverage";
import { mergeQuoteSettings } from "./defaults";
import { measureTrip } from "./geo";
import type { QuoteSettings } from "./schema";

/** Latest quotation settings (cached; refreshed when an admin saves). */
export async function getQuoteSettings(): Promise<QuoteSettings> {
  "use cache";
  cacheTag("quote-settings");
  cacheLife("hours");
  if (!hasServiceKey()) return mergeQuoteSettings(null);
  const { data } = await adminClient().from("quote_settings").select("settings").order("id", { ascending: false }).limit(1).maybeSingle();
  return mergeQuoteSettings(data?.settings);
}

/** Can this website request have an instant price? Used by the forms while typing and again when the request is saved. */
export async function checkCoverage(type: MoveType, addresses: string[], facts: Facts): Promise<Coverage> {
  const { instant: s } = await getQuoteSettings();
  const list = addresses.slice(0, 10);
  const needsTrucks = s.vehicleTypes.length > 0 && type !== "helpers" && hasServiceKey();
  const [m, trucks] = await Promise.all([
    s.enabled && s.moveTypes.includes(type) ? measureTrip({ lat: s.baseLat, lng: s.baseLng }, list) : { baseKm: list.filter((a) => a.trim()).map(() => null), driveKm: null },
    needsTrucks ? adminClient().from("vehicles").select("vehicle_type, capacity_m3").eq("active", true).then((r) => r.data ?? []) : [],
  ]);
  return decideCoverage(s, type, list, m, facts, trucks);
}
/** Whether the form can show a price before any address has been typed. */
export async function startsInstant(type: MoveType): Promise<boolean> {
  const { instant: s } = await getQuoteSettings();
  return s.enabled && s.moveTypes.includes(type);
}
