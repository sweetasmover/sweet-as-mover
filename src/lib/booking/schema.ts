import { z } from "zod";
import { RESTRICTION_IDS } from "./stops";

const str = (max: number) => z.string().trim().max(max);
export const contactSchema = z.object({
  name: str(120).min(1),
  email: z.string().trim().toLowerCase().email().max(200),
  phone: str(40).refine((v) => v.replace(/[^\d]/g, "").length >= 8),
  notes: str(2000).default(""),
});
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** Moving date. ASAP has no date; between needs both ends; older clients send no mode (= specific). */
export const whenSchema = z.object({
  mode: z.enum(["flexible", "asap", "specific", "between"]).default("specific"),
  date: isoDate.or(z.literal("")), dateTo: isoDate.or(z.literal("")).default(""),
  time: str(20), flexible: z.boolean(),
}).superRefine((w, ctx) => {
  if (w.mode !== "asap" && !w.date) ctx.addIssue({ code: "custom", path: ["date"], message: "date required" });
  if (w.mode === "between" && (!w.dateTo || w.dateTo < w.date)) ctx.addIssue({ code: "custom", path: ["dateTo"], message: "bad range" });
});
export const stopSchema = z.object({
  kind: z.enum(["pickup", "dropoff"]),
  address: str(300).min(3),
  property: str(40), stairs: str(40), lift: z.boolean(),
  restrictions: z.array(z.enum(RESTRICTION_IDS)).max(RESTRICTION_IDS.length).default([]),
  walk: str(40).default(""), parking: str(60).default(""), // older forms only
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
