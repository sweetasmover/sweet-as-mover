export type StopLike = { stairs: string; lift: boolean; walk: string; parking: string };
export function stopFlags(s: StopLike): string[] {
  const f: string[] = [];
  if (s.stairs !== "None" && !s.lift) f.push("stairs");
  if (s.walk === "Over 30 m") f.push("long walk");
  if (s.parking === "Hard to park or no truck access") f.push("tricky truck access");
  return f;
}
