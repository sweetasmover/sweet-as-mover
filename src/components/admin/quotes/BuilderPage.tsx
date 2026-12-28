import "server-only";
import { todayNZ } from "@/lib/dates";
import { emailReady } from "@/lib/email";
import type { StaffSession } from "@/lib/admin/auth";
import { getPricing } from "@/lib/getPricing";
import { formatNZD } from "@/lib/settings";
import { KINDS } from "@/lib/quotes/catalogue";
import { measureTrip } from "@/lib/quotes/geo";
import { prefill, suggestKind, type BookingForQuote } from "@/lib/quotes/prefill";
import { requestedText } from "@/lib/quotes/present";
import { inputSchema } from "@/lib/quotes/schema";
import { loadFleet, loadOffers, loadTemplates, type OfferRow } from "@/lib/quotes/server";
import { getQuoteSettings } from "@/lib/quotes/settings";
import { QuoteBuilder } from "./QuoteBuilder";

/** Loads everything the builder needs, for a new quote or a saved draft. */
export async function BuilderPage({ booking: b, me, draft }: { booking: BookingForQuote; me: StaffSession; draft?: OfferRow }) {
  const { general, instant } = await getQuoteSettings();
  const [templates, fleet, pricing, offers, emailOn, trip] = await Promise.all([
    loadTemplates(), loadFleet(), getPricing(), loadOffers(b.id), emailReady(),
    measureTrip({ lat: instant.baseLat, lng: instant.baseLng }, b.stops.map((s) => s.address)).catch(() => null),
  ]);
  if (!templates.length) return <p className="rounded-lg bg-amber-50 p-4 text-amber-900">There are no active quotation templates. An admin can add one in More, Settings, Quotation Templates.</p>;
  const kind = suggestKind(b);
  const t = templates.find((x) => x.kind === kind && x.is_default) ?? templates.find((x) => x.kind === kind) ?? templates[0];
  const saved = draft && inputSchema.safeParse(draft.input);
  const input = saved?.success ? saved.data : prefill(b, t, general, pricing, fleet);
  const order = KINDS.map((k) => k.id as string);
  return <QuoteBuilder key={draft?.id ?? "new"} booking={b} requested={requestedText(b)} routeKm={trip?.driveKm ? { km: trip.driveKm, estimated: trip.estimated } : null}
    templates={[...templates].sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind))} general={general} pricing={pricing} fleet={fleet} today={todayNZ()} emailOn={emailOn}
    me={{ name: me.name, canSend: general.officeCanSend || ["owner", "admin"].includes(me.role) }}
    start={{ input, templateId: draft ? draft.template_id : t.id, id: draft?.id ?? null, updatedAt: draft?.updated_at ?? null, option: draft?.option_no ?? Math.max(0, ...offers.map((o) => o.option_no)) + 1, version: draft?.version ?? 1 }}
    drafts={offers.filter((o) => o.status === "draft" && o.id !== draft?.id).map((o) => ({ id: o.id, option: o.option_no, title: o.title, price: o.hourly ? `${formatNZD(o.input.pricing.hourlyCents)} per hour` : formatNZD(o.total_cents) }))} />;
}
