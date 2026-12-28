// A made-up move, so a template can be previewed without a real customer.
import { DEFAULT_PRICING } from "../pricingConfig";
import { prefill, type BookingForQuote } from "./prefill";
import type { QuoteGeneral, QuoteInput, TemplateContent } from "./schema";

export function sampleInput(c: TemplateContent, g: QuoteGeneral): QuoteInput {
  const far = c.kind === "long_distance" || c.kind === "shared_load";
  const stop = (kind: string, address: string) => ({ kind, address, property_type: null, stairs: null, lift: null, flags: [] });
  const b: BookingForQuote = {
    id: "sample", reference: "SAM-SAMPLE", service: c.pricingMode, status: "request", is_test: true, move_date: "2027-02-12", start_time: "9:00 am", date_flexible: false,
    details: { movers: 2, hours: 4 }, volume_m3: 18, notes: null, high_value_items: null, customer: { full_name: "Alex Sample", email: "", phone: "" },
    stops: c.kind === "labour" ? [stop("job", "10 Example Street, Riccarton")] : [stop("pickup", "10 Example Street, Riccarton"), stop("dropoff", far ? "20 Sample Road, Nelson" : "20 Sample Road, Rolleston")],
    items: [], price: { cents: null, provisional: false },
  };
  const i = prefill(b, { id: "sample", name: c.name, kind: c.kind, content: c, is_default: false, active: true, sort: 0 }, g, DEFAULT_PRICING,
    [{ id: "00000000-0000-4000-8000-000000000000", name: "Sample", vehicle_type: "Box truck", capacity_m3: 20, tail_lift: true, equipment: "" }]);
  return { ...i, pricing: { ...i.pricing, fixedCents: far ? 285000 : 98000 }, schedule: { ...i.schedule, ...(far ? { deliveryFrom: "2027-02-14", deliveryTo: "2027-02-16" } : {}) } };
}
