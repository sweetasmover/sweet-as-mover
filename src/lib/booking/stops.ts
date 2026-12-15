/** Access restrictions a customer can tick for each pickup or drop-off. The id is saved; the flag is what the office sees. */
export const RESTRICTIONS = [
  { id: "narrow_street", label: "Narrow street", hint: "tight space, difficult for trucks", flag: "narrow street" },
  { id: "no_parking", label: "No parking", hint: "limited stopping area for vehicles", flag: "no parking" },
  { id: "steep_driveway", label: "Steep driveway", hint: "trucks may struggle with the slope", flag: "steep driveway" },
  { id: "branches", label: "Overhanging branches", hint: "branches could block the way", flag: "overhanging branches" },
  { id: "power_lines", label: "Low-hanging power lines", hint: "care needed for tall trucks", flag: "low power lines" },
  { id: "long_walk", label: "Long walk", hint: "more than 30 m from the truck to the door", flag: "long walk" },
] as const;
export type RestrictionId = (typeof RESTRICTIONS)[number]["id"];
export const RESTRICTION_IDS = RESTRICTIONS.map((r) => r.id) as [RestrictionId, ...RestrictionId[]];

/** walk and parking come from forms sent before the restrictions list existed. */
export type StopLike = { stairs: string; lift: boolean; restrictions?: readonly string[]; walk?: string; parking?: string };
export function stopFlags(s: StopLike): string[] {
  const f: string[] = [];
  if (s.stairs !== "None" && !s.lift) f.push("stairs");
  for (const r of RESTRICTIONS) if (s.restrictions?.includes(r.id)) f.push(r.flag);
  if (s.walk === "Over 30 m" && !f.includes("long walk")) f.push("long walk");
  if (s.parking === "Hard to park or no truck access") f.push("tricky truck access");
  return f;
}
