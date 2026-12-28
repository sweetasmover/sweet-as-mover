import { z } from "zod";
import { CHARGE_IDS, KIND_IDS, SERVICE_IDS, TIME_IDS, type ServiceId } from "./catalogue";

const str = (max: number) => z.string().trim().max(max);
const text = (max: number) => z.string().transform((s) => s.replace(/\r\n?/g, "\n").trim()).pipe(z.string().max(max));
const cents = z.number().int().min(0).max(10_000_000).nullable();
const hours = z.number().min(0).max(200).nullable();
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal(""));
const clock = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal(""));
const list = z.array(str(300)).max(20);

export const depositSchema = z.object({
  required: z.boolean(),
  mode: z.enum(["percent", "amount"]),
  percent: z.number().min(0).max(100),
  cents,
});

export const vehicleSchema = z.object({
  vehicleId: z.string().uuid().nullable(),
  name: str(80), // the office's own name for the truck, never shown to customers
  type: str(60),
  capacityM3: z.number().min(0).max(200).nullable(),
  tailLift: z.boolean(),
  equipment: str(300),
  qty: z.number().int().min(1).max(10),
});

export const chargeSchema = z.object({ on: z.boolean(), mode: z.enum(CHARGE_IDS), rateCents: cents, hours, cents });

/** Everything staff choose in the builder. Drafts may be incomplete; checkQuote() decides what can be sent. */
export const inputSchema = z.object({
  kind: z.enum(KIND_IDS),
  title: str(80),
  customerFirstName: str(60),
  pickup: str(300),
  delivery: str(300),
  vehicles: z.array(vehicleSchema).max(6),
  movers: z.number().int().min(0).max(20),
  load: z.enum(["dedicated", "shared"]),
  reservedM3: z.number().min(0).max(500).nullable(),
  pricing: z.object({
    mode: z.enum(["hourly", "fixed"]),
    hourlyCents: cents,
    minimumHours: hours,
    incrementMinutes: z.number().int().min(1).max(60),
    estimatedHours: hours,
    yardToYard: z.boolean(),
    yardMinutes: z.number().int().min(0).max(600),
    travelCents: cents,
    travelLabel: str(80),
    fixedCents: cents,
    discount: z.object({ type: z.enum(["none", "amount", "percent"]), value: z.number().min(0).max(10_000_000), label: str(80) }),
    charges: z.array(z.object({ label: str(120), cents })).max(20),
  }),
  services: z.partialRecord(z.enum(SERVICE_IDS), chargeSchema),
  custom: z.array(chargeSchema.extend({ label: str(160) })).max(20),
  inclusions: list,
  exclusions: list,
  conditions: list,
  schedule: z.object({
    date: day, dateTo: day,
    timeMode: z.enum(TIME_IDS), time: clock, timeTo: clock,
    deliveryFrom: day, deliveryTo: day, deliveryTime: clock, deliveryTimeTo: clock,
  }),
  deposit: depositSchema,
  paymentTerms: text(1000),
  validDays: z.number().int().min(1).max(180),
  showEquipment: z.boolean(),
  equipmentStatement: text(600),
  body: text(6000), // wording with {{variables}}
  /** The message after staff edited it by hand, and the automatic message it was based on. */
  edited: z.object({ text: text(8000), base: z.string().max(8000) }).nullable(),
  sender: str(80),
  signature: text(300),
  internalNote: text(2000), // never leaves SAM Office
});
export type QuoteInput = z.infer<typeof inputSchema>;
export type QuoteVehicle = z.infer<typeof vehicleSchema>;
export type ServiceCharge = z.infer<typeof chargeSchema>;
export type Deposit = z.infer<typeof depositSchema>;

export const templateSchema = z.object({
  name: str(80).min(1),
  kind: z.enum(KIND_IDS),
  body: text(6000).pipe(z.string().min(20)),
  pricingMode: z.enum(["hourly", "fixed"]),
  load: z.enum(["dedicated", "shared"]),
  timeMode: z.enum(TIME_IDS),
  services: z.partialRecord(z.enum(SERVICE_IDS), z.enum(CHARGE_IDS)),
  equipmentStatement: text(600), // empty = the standard statement from the general settings
  conditions: list,
  exclusions: list,
  deposit: depositSchema.nullable(), // null = the general deposit setting
  validDays: z.number().int().min(1).max(180).nullable(), // null = the general setting
});
export type TemplateContent = z.infer<typeof templateSchema>;
export type QuoteTemplate = { id: string; name: string; kind: string; content: TemplateContent; is_default: boolean; active: boolean; sort: number; updated_at?: string };

export const generalSchema = z.object({
  equipmentStatement: text(600).pipe(z.string().min(1)),
  labourEquipmentStatement: text(600),
  validDays: z.number().int().min(1).max(180),
  deposit: depositSchema,
  paymentTerms: text(1000),
  paymentInstructions: text(1000),
  senderName: str(80), // empty = the staff member who sends it
  signature: text(300).pipe(z.string().min(1)),
  smsText: str(300).pipe(z.string().includes("{link}")),
  officeCanSend: z.boolean(),
});
export type QuoteGeneral = z.infer<typeof generalSchema>;

export const instantSchema = z.object({
  enabled: z.boolean(),
  baseAddress: str(200).min(3),
  baseLat: z.number().min(-48).max(-33),
  baseLng: z.number().min(165).max(180),
  radiusKm: z.number().min(1).max(1000),
  maxDriveKm: z.number().min(1).max(2000),
  vehicleTypes: z.array(str(60)).max(20),
  moveTypes: z.array(z.enum(["fixed", "hourly", "helpers"])).max(3),
  review: z.object({
    outsideTowns: z.boolean(), unmeasured: z.boolean(), sameDay: z.boolean(), access: z.boolean(),
    heavy: z.boolean(), highValue: z.boolean(), unknownItems: z.boolean(), maxVolumeM3: z.number().min(0).max(500).nullable(),
  }),
});
export type InstantSettings = z.infer<typeof instantSchema>;
export type QuoteSettings = { general: QuoteGeneral; instant: InstantSettings };
export type { ServiceId };
