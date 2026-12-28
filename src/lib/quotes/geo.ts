import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ROAD_FACTOR, straightKm, type LatLng, type Measured } from "./coverage";

const key = () => process.env.GOOGLE_MAPS_API_KEY;

/** Finds an address on the map with the same Google key as the address suggestions. Failures throw, so they aren't cached. */
async function lookup(address: string): Promise<LatLng> {
  "use cache";
  cacheTag("geo");
  cacheLife("weeks");
  const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key()!, "X-Goog-FieldMask": "places.location" },
    body: JSON.stringify({ textQuery: `${address}, New Zealand`, regionCode: "NZ", languageCode: "en-NZ", pageSize: 1 }),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`place lookup ${res.status}`);
  const p = ((await res.json()) as { places?: { location?: { latitude: number; longitude: number } }[] }).places?.[0]?.location;
  if (!p) throw new Error("place not found");
  return { lat: p.latitude, lng: p.longitude };
}
export async function geocode(address: string): Promise<LatLng | null> {
  const a = address.replace(/\s+/g, " ").trim().toLowerCase();
  if (!key() || a.length < 6 || a.length > 300) return null;
  try { return await lookup(a); } catch (e) { console.error("Distance check:", (e as Error).message); return null; }
}

/** Real driving distance. Needs Google's Routes API on the same key; without it the caller estimates. */
async function drive(coords: string): Promise<number> {
  "use cache";
  cacheTag("geo");
  cacheLife("weeks");
  const pts = (JSON.parse(coords) as LatLng[]).map((p) => ({ location: { latLng: { latitude: p.lat, longitude: p.lng } } }));
  const res = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key()!, "X-Goog-FieldMask": "routes.distanceMeters" },
    body: JSON.stringify({ origin: pts[0], destination: pts.at(-1), intermediates: pts.slice(1, -1), travelMode: "DRIVE" }),
    signal: AbortSignal.timeout(4000),
  });
  if (!res.ok) throw new Error(`route ${res.status}`);
  const m = ((await res.json()) as { routes?: { distanceMeters?: number }[] }).routes?.[0]?.distanceMeters;
  if (!m) throw new Error("no route");
  return m / 1000;
}

export type Trip = Measured & { estimated: boolean };
/** Distance of each address from the base, and the trip from the first address to the last. Null means it couldn't be measured. */
export async function measureTrip(base: LatLng, addresses: string[]): Promise<Trip> {
  const pts = await Promise.all(addresses.map((a) => (a.trim() ? geocode(a) : null)));
  const baseKm = addresses.flatMap((a, i) => (a.trim() ? [pts[i] ? straightKm(base, pts[i]!) : null] : []));
  const found = pts.filter((p): p is LatLng => !!p);
  if (found.length < 2 || baseKm.includes(null)) return { baseKm, driveKm: null, estimated: true };
  try { return { baseKm, driveKm: await drive(JSON.stringify(found)), estimated: false }; } catch {
    return { baseKm, driveKm: found.slice(1).reduce((n, p, i) => n + straightKm(found[i], p), 0) * ROAD_FACTOR, estimated: true };
  }
}
