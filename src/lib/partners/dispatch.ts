// Pure helpers for the Dispatch Centre (no database access).

/** "SAM-J-7K3Q9P": short, readable, no 0/O/1/I confusion. */
export function newOfferReference(rand: () => number = Math.random): string {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(rand() * chars.length)];
  return `SAM-J-${s}`;
}

/** "$1,234.50" / "1234.5" -> 123450 cents. Null when blank or not a valid amount. */
export function dollarsToCents(v: string | null | undefined): number | null {
  const s = (v ?? "").replace(/[$,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

export type UnpaidJob = { id: string; partner_id: string | null; payout_cents: number; status: string; payout_id: string | null };

/** Completed jobs not yet paid, grouped by partner, biggest first. */
export function unpaidByPartner(jobs: UnpaidJob[]) {
  const map = new Map<string, { partnerId: string; jobIds: string[]; totalCents: number }>();
  for (const j of jobs) {
    if (j.status !== "completed" || j.payout_id || !j.partner_id) continue;
    const g = map.get(j.partner_id) ?? { partnerId: j.partner_id, jobIds: [], totalCents: 0 };
    g.jobIds.push(j.id);
    g.totalCents += j.payout_cents;
    map.set(j.partner_id, g);
  }
  return [...map.values()].sort((a, b) => b.totalCents - a.totalCents);
}
