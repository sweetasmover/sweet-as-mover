// Pure: who gets a new-job alert, and what it says. No customer details ever go in an alert.
import { formatNZDate } from "../dates";
import { formatNZD } from "../settings";

export type AlertPartner = { id: string; email: string; mobile: string; regions: string[]; notify_email: boolean; notify_sms: boolean };
export type AlertOffer = { reference: string; region: string; from_area: string; to_area: string | null; move_date: string; start_time: string | null; payout_cents: number; offered_to: string | null };

export function servesRegion(regions: string[], region: string): boolean {
  return regions.includes(region) || regions.includes("Nationwide");
}

export function alertRecipients(partners: AlertPartner[], offer: AlertOffer) {
  const targets = offer.offered_to ? partners.filter((p) => p.id === offer.offered_to) : partners.filter((p) => servesRegion(p.regions, offer.region));
  return targets.flatMap((p) => [
    ...(p.notify_email && p.email ? [{ partner_id: p.id, channel: "email" as const, recipient: p.email }] : []),
    ...(p.notify_sms && p.mobile ? [{ partner_id: p.id, channel: "sms" as const, recipient: p.mobile }] : []),
  ]);
}

export function jobAlertText(o: AlertOffer, siteUrl: string, direct: boolean) {
  const where = o.to_area ? `${o.from_area} to ${o.to_area}` : o.from_area;
  const when = `${formatNZDate(o.move_date)}${o.start_time ? `, ${o.start_time}` : ""}`;
  const pay = formatNZD(o.payout_cents);
  const link = `${siteUrl.replace(/\/$/, "")}/partner/jobs`;
  const subject = `${direct ? "Job offered to you" : "New job"}: ${where}, ${pay}`;
  const body = [
    direct ? "Kia ora, we'd like to offer you this job." : "Kia ora, a new job is available in your area.",
    "",
    `Where: ${where}`, `When: ${when}`, `Your payout: ${pay} (excl GST)`, `Reference: ${o.reference}`,
    "",
    `See the details and accept it here: ${link}`,
    "First to accept gets the job.",
    "",
    "Sweet as Mover",
    "You can turn these alerts off in your partner account.",
  ].join("\n");
  const sms = `Sweet as Mover: ${direct ? "job offered to you" : "new job"} ${where}, ${formatNZDate(o.move_date)}, ${pay}. Accept: ${link}`;
  return { subject, body, sms };
}
