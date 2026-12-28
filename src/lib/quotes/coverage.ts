// Decides whether a website request gets an instant price or goes to the office for a manual quote. Pure.
import { tripType } from "../tripDistance";
import type { InstantSettings } from "./schema";

export type LatLng = { lat: number; lng: number };
export type MoveType = "fixed" | "hourly" | "helpers";
export type Measured = { baseKm: (number | null)[]; driveKm: number | null };
export type Facts = { volumeM3?: number; sameDay?: boolean; access?: boolean; heavy?: boolean; highValue?: boolean; unknownItems?: boolean };
export type Coverage = { instant: boolean; far: boolean; reasons: string[] };

export function straightKm(a: LatLng, b: LatLng): number {
  const r = Math.PI / 180, dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}
/** Roads are longer than a straight line. Used only when Google can't give the real driving distance. */
export const ROAD_FACTOR = 1.3;

export function decideCoverage(s: InstantSettings, type: MoveType, addresses: string[], m: Measured, f: Facts, trucks: { vehicle_type: string; capacity_m3: number | null }[]): Coverage {
  const reasons: string[] = [];
  const given = addresses.filter((a) => a.trim());
  const trip = tripType(given);
  if (!s.enabled) reasons.push("Instant quotes are switched off: work out the price");
  if (!s.moveTypes.includes(type)) reasons.push("This type of move is quoted by hand");

  // Every address has to be inside the area, collections and deliveries alike.
  const outside = m.baseKm.some((k) => k != null && k > s.radiusKm);
  const tooFar = m.driveKm != null && m.driveKm > s.maxDriveKm;
  // With no measurement at all, a town we know is far away still counts as outside.
  const unknownPlace = given.length > 0 && m.baseKm.some((k) => k == null);
  const farTown = trip.far && (s.review.outsideTowns || unknownPlace);
  if (farTown) reasons.push(trip.interIsland ? "Inter-island move: work out the price" : "Long-distance move: work out the price");
  else if (outside) reasons.push(`Outside the ${s.radiusKm} km instant quote area: work out the price`);
  if (tooFar && !farTown) reasons.push(`Trip of about ${Math.round(m.driveKm!)} km is over the ${s.maxDriveKm} km limit: work out the price`);
  if (unknownPlace && s.review.unmeasured && !farTown) reasons.push("Couldn't measure the distance: check the addresses and work out the price");

  const r = s.review;
  if (r.sameDay && f.sameDay) reasons.push("Same-day or urgent move: work out the price");
  if (r.access && f.access) reasons.push("Access difficulties: work out the price");
  if (r.heavy && f.heavy) reasons.push("Heavy or special items: work out the price");
  if (r.highValue && f.highValue) reasons.push("High-value items: work out the price");
  if (r.unknownItems && f.unknownItems) reasons.push("Items without measurements: work out the price");
  if (r.maxVolumeM3 != null && (f.volumeM3 ?? 0) > r.maxVolumeM3) reasons.push(`Load is over ${r.maxVolumeM3} m³: work out the price`);
  if (type !== "helpers" && s.vehicleTypes.length) {
    const ok = trucks.filter((t) => s.vehicleTypes.includes(t.vehicle_type));
    if (!ok.length) reasons.push("No active truck of an instant quote type");
    else if (f.volumeM3 && !ok.some((t) => t.capacity_m3 == null || Number(t.capacity_m3) >= f.volumeM3!)) reasons.push("Load is bigger than the trucks used for instant quotes: work out the price");
  }
  return { instant: reasons.length === 0, far: farTown || outside || tooFar, reasons };
}
