import { z } from "zod";

const str = (max: number) => z.string().trim().max(max);
export const contactSchema = z.object({
  name: str(120).min(1),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: str(40).refine((v) => v.replace(/[^\d]/g, "").length >= 8),
  notes: str(2000).default(""),
});
export const whenSchema = z.object({ date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: str(20), flexible: z.boolean() });
export const stopSchema = z.object({
  kind: z.enum(["pickup", "dropoff"]),
  address: str(300).min(3),
  property: str(40), stairs: str(40), lift: z.boolean(), walk: str(40), parking: str(60),
});
const hours = z.number().min(0.25).max(24);

export const requestSchema = z.discriminatedUnion("service", [
  z.object({
    service: z.literal("helpers"),
    helpers: z.number().int().min(1).max(4), hours, packing: z.boolean(),
    address: str(300).min(3), when: whenSchema, contact: contactSchema,
  }),
  z.object({
    service: z.literal("hourly"),
    tier: z.enum(["standard", "premium"]), movers: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]),
    bedrooms: z.number().int().min(0).max(5), hours, packing: z.boolean(), packers: z.number().int().min(1).max(4),
    packingHours: hours, supplies: z.boolean(),
    stops: z.array(stopSchema).min(2).max(10), when: whenSchema, contact: contactSchema,
    highValue: str(2000).default(""), termsAccepted: z.literal(true),
  }),
  z.object({
    service: z.literal("fixed"),
    stops: z.array(stopSchema).min(2).max(10), when: whenSchema, contact: contactSchema,
    qty: z.record(z.string().max(40), z.number().int().min(0).max(500)),
    custom: z.array(z.object({
      id: str(60), name: str(120), lengthCm: str(10), widthCm: str(10), heightCm: str(10), qty: z.number().int().min(1).max(100),
    })).max(30),
    termsAccepted: z.literal(true),
  }),
]);
export type RequestInput = z.infer<typeof requestSchema>;
