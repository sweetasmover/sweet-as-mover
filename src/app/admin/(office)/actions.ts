"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { ALL_STATUSES } from "@/lib/admin/labels";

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
    total_cents: totalCents, deposit_cents: deposit, inputs: last?.inputs ?? {}, price_settings_id: last?.price_settings_id ?? null,
    approved_by: me.userId, expires_at: new Date(Date.now() + 14 * 864e5).toISOString(),
  });
  if (error) throw new Error("Could not save quote");
  await sb.from("bookings").update({ status: "quoted" }).eq("id", id);
  await sb.from("audit_events").insert({ booking_id: id, actor: me.userId, event: "quote_approved", data: { totalCents, reason, by: me.name } });
  revalidatePath(`/admin/bookings/${b?.reference}`);
}
