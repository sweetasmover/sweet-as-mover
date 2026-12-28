// The starting templates and settings. The database is seeded from these; admins then change them in SAM Office.
import type { QuoteKind } from "./catalogue";
import type { Deposit, InstantSettings, QuoteGeneral, TemplateContent } from "./schema";

export const EQUIPMENT = "Our truck is equipped with trolleys, securing straps, moving blankets and mattress protectors where required, to help secure and protect your belongings throughout the moving process.";
const DEPOSIT: Deposit = { required: true, mode: "percent", percent: 20, cents: null };

export const DEFAULT_GENERAL: QuoteGeneral = {
  equipmentStatement: EQUIPMENT,
  labourEquipmentStatement: "Our team will bring trolleys and basic hand tools where required. A truck, moving blankets and straps aren't included in a labour-only booking.",
  validDays: 14,
  deposit: DEPOSIT,
  paymentTerms: "Final payment is due when the job is finished.",
  paymentInstructions: "Once you accept, we'll send you an invoice with the payment details. Your booking is confirmed once the deposit is paid and we've confirmed it in writing.",
  senderName: "",
  signature: "Sweet as Mover",
  smsText: "Hi {name}, your Sweet as Mover quote is ready. View and accept it here: {link}",
  officeCanSend: true,
};

/** Until an admin changes them, these keep today's behaviour: instant prices in greater Christchurch, everything else by hand. */
export const DEFAULT_INSTANT: InstantSettings = {
  enabled: true, baseAddress: "25/12 Symes Road, Wigram, Christchurch", baseLat: -43.5527, baseLng: 172.5487,
  radiusKm: 40, maxDriveKm: 60, vehicleTypes: [], moveTypes: ["fixed", "hourly", "helpers"],
  review: { outsideTowns: true, unmeasured: false, sameDay: false, access: false, heavy: false, highValue: false, unknownItems: false, maxVolumeM3: null },
};

const CLOSE = `If you are happy with our offer, please accept our quotation so we can finalise your booking.

Kind regards,
{{staff_name}}
{{signature}}`;
const EXTRA = `{{additional_services_and_charges}}

{{exclusions}}

{{special_conditions}}

{{deposit_and_payment_terms}}`;

const FIXED = `Hi {{customer_first_name}},

Thank you for giving us the opportunity to assist with your upcoming relocation.

We would be happy to assist you with your move from {{pickup_location}} to {{delivery_location}} for a total fixed price of {{quote_total}} including GST.

Our quotation includes:
* {{vehicle_capacity}} m³ truck {{tail_lift_description}}
* {{number_of_movers}} professional movers
* {{core_services}}
* {{selected_included_services}}

{{equipment_statement}}

Proposed moving arrangements:
* Moving date: {{moving_date}}
* Proposed start time: {{proposed_start_time}}

${EXTRA}

{{all_inclusive_statement}}

${CLOSE}`;

const HOURLY = `Hi {{customer_first_name}},

Thank you for considering Sweet as Mover for your upcoming relocation.

We would be happy to assist you with your move from {{pickup_location}} to {{delivery_location}} at an hourly rate of {{hourly_rate}} including GST.

Our quotation includes:
* {{vehicle_capacity}} m³ truck {{tail_lift_description}}
* {{number_of_movers}} professional movers
* {{core_services}}
* {{selected_included_services}}

{{equipment_statement}}

Booking details:
* Moving date: {{moving_date}}
* Proposed start time: {{proposed_start_time}}
* Minimum booking: {{minimum_hours}}
* Estimated duration: {{estimated_duration}}
* Estimated total: {{estimated_total}}
* {{yard_to_yard}}
* Additional charges: {{additional_charges}}

{{exclusions}}

{{special_conditions}}

{{deposit_and_payment_terms}}

${CLOSE}`;

const LONG = `Hi {{customer_first_name}},

Thank you for considering Sweet as Mover for your upcoming relocation from {{pickup_location}} to {{delivery_location}}.

We would be happy to offer you a total fixed price of {{quote_total}} including GST.

Our quotation includes:
* {{vehicle_capacity}} m³ truck {{tail_lift_description}}
* {{number_of_movers}} professional movers
* {{service_type}}
* {{core_services}}
* {{selected_included_services}}

{{equipment_statement}}

Proposed relocation schedule:
* Collection: {{collection_date_or_window}}
* Proposed collection time: {{proposed_start_time}}
* Estimated delivery: {{delivery_date_or_window}}
* Reserved load volume: {{reserved_volume}} m³

${EXTRA}

{{all_inclusive_statement}}

If you are happy with our offer, please accept our quotation so we can finalise your moving arrangements.

Kind regards,
{{staff_name}}
{{signature}}`;

const SHARED = `Hi {{customer_first_name}},

We would be happy to assist with your relocation from {{pickup_location}} to {{delivery_location}} at a discounted shared-load rate of {{quote_total}} including GST.

Our quotation includes:
* Reserved truck space of {{reserved_volume}} m³
* {{number_of_movers}} professional movers
* {{core_services}}
* {{selected_included_services}}

{{equipment_statement}}

Proposed schedule:
* Collection: {{collection_date_or_window}}
* Proposed collection time: {{proposed_start_time}}
* Estimated delivery: {{delivery_date_or_window}}

As this is a shared-load service, collection and delivery arrangements are subject to our confirmed truck schedule and availability.

${EXTRA}

${CLOSE}`;

const LABOUR = `Hi {{customer_first_name}},

Thank you for considering Sweet as Mover.

We would be happy to help at {{pickup_location}} at an hourly rate of {{hourly_rate}} including GST for the whole team.

Our quotation includes:
* {{number_of_movers}} professional movers
* {{core_services}}
* {{selected_included_services}}

This is a labour-only service, so a truck is not included. {{equipment_statement}}

Booking details:
* Date: {{moving_date}}
* Proposed start time: {{proposed_start_time}}
* Minimum booking: {{minimum_hours}}
* Estimated duration: {{estimated_duration}}
* Estimated total: {{estimated_total}}
* Additional charges: {{additional_charges}}

{{exclusions}}

{{special_conditions}}

{{deposit_and_payment_terms}}

${CLOSE}`;

const std = { loading: "included", transport: "included", unloading: "included", protection: "included", placement: "included" } as const;
const t = (kind: QuoteKind, name: string, body: string, o: Partial<TemplateContent> = {}): TemplateContent => ({
  name, kind, body, pricingMode: "fixed", load: "dedicated", timeMode: "estimated", services: std, equipmentStatement: "", conditions: [], exclusions: [], deposit: null, validDays: null, ...o,
});

export const DEFAULT_TEMPLATES: TemplateContent[] = [
  t("local_hourly", "Local Move: Hourly Rate", HOURLY, { pricingMode: "hourly" }),
  t("local_fixed", "Local Move: Fixed Price", FIXED),
  t("regional", "Long Local / Regional Move", FIXED),
  t("long_distance", "Long-Distance / Inter-Island Move", LONG, { timeMode: "tbc", deposit: { ...DEPOSIT, percent: 30 } }),
  t("shared_load", "Shared Load / Backload", SHARED, { load: "shared", timeMode: "tbc", deposit: { ...DEPOSIT, percent: 30 } }),
  t("packing", "Packing and Moving Service", FIXED.replace("assist you with your move", "take care of the packing and moving for your relocation"), { services: { ...std, packing: "included", materials: "included" } }),
  t("labour", "Labour-Only Service", LABOUR, { pricingMode: "hourly", services: { loading: "included", unloading: "included" } }),
  t("custom", "Custom Quotation", FIXED, { services: {}, timeMode: "tbc" }),
];

/** Saved settings over the defaults, so a setting added later always has a value. */
export function mergeQuoteSettings(saved: unknown): { general: QuoteGeneral; instant: InstantSettings } {
  const s = (saved ?? {}) as { general?: Partial<QuoteGeneral>; instant?: Partial<InstantSettings> };
  return {
    general: { ...DEFAULT_GENERAL, ...s.general, deposit: { ...DEFAULT_GENERAL.deposit, ...s.general?.deposit } },
    instant: { ...DEFAULT_INSTANT, ...s.instant, review: { ...DEFAULT_INSTANT.review, ...s.instant?.review } },
  };
}
