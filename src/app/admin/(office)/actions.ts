"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { ALL_STATUSES } from "@/lib/admin/labels";
import { nzLocalToIso } from "@/lib/admin/nzTime";
import { scheduleCalendarSync } from "@/lib/google/calendar";

export async function signOut() {
  const sb = await userClient();
  await sb.auth.signOut();
  redirect("/admin/login");
}

export async function updateStatus(formData: FormData) {
  const me = await requireOffice();
  const id = z.string().uuid().parse(formData.get("id"));
  const status = z.enum(ALL_STATUSES as [string, ...string[]]).parse(formData.get("status"));
  const sb = await userClient();
  const { data: before } = await sb.from("bookings").select("status, reference").eq("id", id).single();
  const { error } = await sb.from("bookings").update({ status }).eq("id", id);
  if (error) throw new Error("Could not update status");
  await sb.from("audit_events").insert({ booking_id: id, actor: me.userId, event: "status_changed", data: { from: before?.status, to: status, by: me.name } });
  scheduleCalendarSync(id);
  revalidatePath(`/admin/bookings/${before?.reference}`);
}

export async function addNote(formData: FormData) {
  const me = await requireOffice();
  const id = z.string().uuid().parse(formData.get("id"));
  const body = z.string().trim().min(1).max(4000).parse(formData.get("body"));
  const sb = await userClient();
  const { data: b } = await sb.from("bookings").select("reference").eq("id", id).single();
  await sb.from("booking_notes").insert({ booking_id: id, author: me.userId, author_name: me.name, body });
  revalidatePath(`/admin/bookings/${b?.reference}`);
}

/** Approve a fixed price: creates a new quote version. Earlier versions are kept unchanged. */
export async function approveQuote(formData: FormData) {
  const me = await requireOffice();
  const id = z.string().uuid().parse(formData.get("id"));
  const dollars = z.coerce.number().positive().max(100000).parse(formData.get("total"));
  const reason = z.string().trim().max(500).parse(formData.get("reason") ?? "");
  const totalCents = Math.round(dollars * 100);
  const sb = await userClient();
  const { data: last } = await sb.from("quote_versions").select("version, inputs, price_settings_id").eq("booking_id", id).order("version", { ascending: false }).limit(1).single();
  const { data: b } = await sb.from("bookings").select("reference").eq("id", id).single();
  const deposit = Math.round(totalCents * 0.2);
  const { error } = await sb.from("quote_versions").insert({
    booking_id: id, version: (last?.version ?? 0) + 1, kind: "fixed_approved",
    lines: [{ label: "Approved fixed price", cents: totalCents, note: reason || undefined }],
    total_cents: totalCents, deposit_cents: deposit, inputs: { ...(last?.inputs as object | null), quoteOffer: undefined, includes: undefined, hourly: undefined }, price_settings_id: last?.price_settings_id ?? null,
    approved_by: me.userId, expires_at: new Date(Date.now() + 14 * 864e5).toISOString(),
  });
  if (error) throw new Error("Could not save quote");
  await sb.from("bookings").update({ status: "quoted" }).eq("id", id);
  await sb.from("audit_events").insert({ booking_id: id, actor: me.userId, event: "quote_approved", data: { totalCents, reason, by: me.name } });
  scheduleCalendarSync(id);
  revalidatePath(`/admin/bookings/${b?.reference}`);
}

/**
 * Assign a truck and crew to a booking. All rows are inserted in ONE statement, so either every
 * resource is reserved or none is. The database rejects any overlap with another job, hold or block.
 */
export async function assignResources(formData: FormData) {
  const me = await requireOffice();
  const p = z.object({
    id: z.string().uuid(),
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/),
    hours: z.coerce.number().min(0.25).max(48),
    bufferMinutes: z.coerce.number().min(0).max(240),
  }).parse({ id: formData.get("id"), start: formData.get("start"), hours: formData.get("hours"), bufferMinutes: formData.get("buffer") });
  const vehicle = String(formData.get("vehicle") ?? "");
  const staffIds = formData.getAll("staff").map(String).filter(Boolean);
  if (!vehicle && staffIds.length === 0) return;
  const startIso = nzLocalToIso(p.start);
  const end = new Date(new Date(startIso).getTime() + (p.hours * 60 + p.bufferMinutes) * 60000).toISOString();
  const during = `[${startIso},${end})`;
  const rows = [
    ...(vehicle ? [{ booking_id: p.id, vehicle_id: z.string().uuid().parse(vehicle), kind: "job", during }] : []),
    ...staffIds.map((s) => ({ booking_id: p.id, staff_id: z.string().uuid().parse(s), kind: "job", during })),
  ];
  const sb = await userClient();
  const { data: b } = await sb.from("bookings").select("reference").eq("id", p.id).single();
  const { error } = await sb.from("reservations").insert(rows);
  if (error) {
    redirect(`/admin/bookings/${b?.reference}?e=${error.code === "23P01" ? "clash" : "assign"}`);
  }
  await sb.from("audit_events").insert({ booking_id: p.id, actor: me.userId, event: "resources_assigned", data: { start: startIso, end, vehicle: vehicle || null, staff: staffIds, by: me.name } });
  scheduleCalendarSync(p.id);
  revalidatePath(`/admin/bookings/${b?.reference}`);
}

export async function releaseResources(formData: FormData) {
  const me = await requireOffice();
  const id = z.string().uuid().parse(formData.get("id"));
  const sb = await userClient();
  const { data: b } = await sb.from("bookings").select("reference").eq("id", id).single();
  await sb.from("reservations").update({ released_at: new Date().toISOString() }).eq("booking_id", id).is("released_at", null);
  await sb.from("audit_events").insert({ booking_id: id, actor: me.userId, event: "resources_released", data: { by: me.name } });
  scheduleCalendarSync(id);
  revalidatePath(`/admin/bookings/${b?.reference}`);
}

/** Set or change the moving day (for ASAP, flexible and date-range requests, or when the customer reschedules). */
export async function setMoveDate(formData: FormData) {
  const me = await requireOffice();
  const p = z.object({
    id: z.string().uuid(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time: z.string().trim().min(1).max(20),
  }).parse({ id: formData.get("id"), date: formData.get("date"), time: formData.get("time") });
  const sb = await userClient();
  const { data: before } = await sb.from("bookings").select("reference, move_date, start_time").eq("id", p.id).single();
  const { error } = await sb.from("bookings").update({ move_date: p.date, start_time: p.time }).eq("id", p.id);
  if (error) throw new Error("Could not change the date");
  await sb.from("audit_events").insert({ booking_id: p.id, actor: me.userId, event: "date_changed", data: { from: before?.move_date, to_date: p.date, time: p.time, by: me.name } });
  scheduleCalendarSync(p.id);
  revalidatePath(`/admin/bookings/${before?.reference}`);
}
