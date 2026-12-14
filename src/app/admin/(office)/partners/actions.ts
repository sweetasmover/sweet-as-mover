"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { ALL_PARTNER_STATUSES } from "@/lib/partners/constants";

export async function updatePartner(f: FormData) {
  await requireOffice();
  const d = z.object({
    id: z.string().uuid(),
    status: z.enum(ALL_PARTNER_STATUSES as [string, ...string[]]),
    message_to_partner: z.string().trim().max(1000),
    admin_note: z.string().trim().max(2000),
  }).parse(Object.fromEntries(f));
  const sb = await userClient();
  const { data: before } = await sb.from("partners").select("status, approved_at").eq("id", d.id).single();
  const approvedAt = d.status === "approved" ? (before?.approved_at ?? new Date().toISOString()) : before?.approved_at ?? null;
  const { error } = await sb.from("partners").update({
    status: d.status, message_to_partner: d.message_to_partner || null, admin_note: d.admin_note || null, approved_at: approvedAt,
  }).eq("id", d.id);
  if (error) throw new Error("Couldn't save the partner.");
  revalidatePath("/admin/partners");
  revalidatePath(`/admin/partners/${d.id}`);
}

export async function reviewDocument(f: FormData) {
  const me = await requireOffice();
  const d = z.object({
    id: z.string().uuid(), partner: z.string().uuid(),
    status: z.enum(["accepted", "rejected", "pending"]), review_note: z.string().trim().max(500),
  }).parse(Object.fromEntries(f));
  const sb = await userClient();
  await sb.from("partner_documents").update({ status: d.status, review_note: d.review_note || null, reviewed_by: me.userId, reviewed_at: new Date().toISOString() }).eq("id", d.id);
  revalidatePath(`/admin/partners/${d.partner}`);
}
