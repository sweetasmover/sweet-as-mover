/** Convert "YYYY-MM-DDTHH:mm" in Pacific/Auckland (incl. daylight saving) to an ISO UTC string. */
export function nzLocalToIso(local: string): string {
  const [d, t] = local.split("T");
  const [y, m, day] = d.split("-").map(Number);
  const [hh, mm] = t.split(":").map(Number);
  const target = Date.UTC(y, m - 1, day, hh, mm);
  let guess = target;
  for (let i = 0; i < 2; i++) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
        .formatToParts(new Date(guess)).map((x) => [x.type, x.value]),
    );
    guess -= Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute) - target;
  }
  return new Date(guess).toISOString();
}

/** "8:00 am" -> "08:00" */
export function to24h(t: string): string {
  const m = /^(\d{1,2}):(\d{2})\s*(am|pm)$/i.exec(t.trim());
  if (!m) return "08:00";
  let h = Number(m[1]) % 12;
  if (m[3].toLowerCase() === "pm") h += 12;
  return `${String(h).padStart(2, "0")}:${m[2]}`;
}

export const nzDateOf = (iso: string) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(iso));
export const nzClock = (iso: string) =>
  new Intl.DateTimeFormat("en-NZ", { timeZone: "Pacific/Auckland", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

/** Parse a Postgres tstzrange text like ["2027-02-15 19:00:00+00","2027-02-15 23:30:00+00") */
export function parseRange(r: string): [string, string] | null {
  const m = /^[[(]"?([^",]+)"?,"?([^",)\]]+)"?[)\]]$/.exec(r);
  if (!m) return null;
  const fix = (s: string) => new Date(s.trim().replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00")).toISOString();
  try { return [fix(m[1]), fix(m[2])]; } catch { return null; }
}
