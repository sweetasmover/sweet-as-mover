// Pure helpers for the partner portal (no database access).
import { addDays, mondayOf } from "../admin/overview";

export type PartnerOffer = {
  id: string; reference: string; job_type: string; region: string; from_area: string; to_area: string | null;
  move_date: string; start_time: string | null; est_hours: number | null; movers_required: number; volume_m3: number | null;
  property: string | null; access_notes: string | null; equipment: string | null; payout_cents: number;
  is_direct_offer: boolean; status: string; is_mine: boolean | null; assigned_at: string | null; started_at: string | null;
  completed_at: string | null; is_paid: boolean; created_at: string;
};
export type OfferPrivate = { offer_id: string; customer_name: string | null; customer_phone: string | null; pickup_address: string | null; dropoff_address: string | null; instructions: string | null };
export type PartnerPayout = { id: string; amount_cents: number; paid_on: string; reference: string | null; note: string | null };

export const OFFER_COLUMNS = "id, reference, job_type, region, from_area, to_area, move_date, start_time, est_hours, movers_required, volume_m3, property, access_notes, equipment, payout_cents, is_direct_offer, status, is_mine, assigned_at, started_at, completed_at, is_paid, created_at";

const byDate = (a: PartnerOffer, b: PartnerOffer) => a.move_date.localeCompare(b.move_date) || (a.start_time ?? "").localeCompare(b.start_time ?? "");

export function splitOffers(offers: PartnerOffer[]) {
  const available = offers.filter((o) => o.status === "open" && !o.is_mine).sort(byDate);
  const mine = offers.filter((o) => o.is_mine);
  const upcoming = mine.filter((o) => o.status === "assigned" || o.status === "in_progress").sort(byDate);
  const completed = mine.filter((o) => o.status === "completed").sort((a, b) => b.move_date.localeCompare(a.move_date));
  return { available, upcoming, completed };
}

/** NZ date (YYYY-MM-DD) that a completed job counts towards: the day it was marked complete, or its move date. */
const doneOn = (o: PartnerOffer) => (o.completed_at ? new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(new Date(o.completed_at)) : o.move_date);

export function earningsSummary(offers: PartnerOffer[], today: string) {
  const { completed } = splitOffers(offers);
  const weekStart = mondayOf(today);
  const weekEnd = addDays(weekStart, 6);
  const sum = (list: PartnerOffer[]) => list.reduce((t, o) => t + o.payout_cents, 0);
  const thisWeek = completed.filter((o) => { const d = doneOn(o); return d >= weekStart && d <= weekEnd; });
  return {
    weekCents: sum(thisWeek),
    unpaidCents: sum(completed.filter((o) => !o.is_paid)),
    paidCents: sum(completed.filter((o) => o.is_paid)),
    completedCount: completed.length,
  };
}

/** "Riccarton → Rolleston" */
export const route = (o: Pick<PartnerOffer, "from_area" | "to_area">) => (o.to_area ? `${o.from_area} → ${o.to_area}` : o.from_area);

/** Open jobs posted since the partner last looked at Find jobs. */
export const newJobCount = (offers: PartnerOffer[], seenAt: string | null) =>
  splitOffers(offers).available.filter((o) => !seenAt || o.created_at > seenAt).length;
