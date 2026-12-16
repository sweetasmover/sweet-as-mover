"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { adminClient } from "@/lib/supabase/admin";
import { userClient } from "@/lib/supabase/server";
import { deleteXeroLink, getXeroLink, noteXeroError, revoke } from "@/lib/xero/client";
import { checkPayments } from "@/lib/xero/invoices";
import { prepareReminders } from "@/lib/xero/reminders";

async function manager() {
  const me = await requireOffice();
  if (!["owner", "admin"].includes(me.role)) redirect("/admin/xero?x=role");
  return me;
}
const theme = z.string().uuid().or(z.literal("")).transform((v) => v || null);

export async function saveTemplate(f: FormData) {
  await manager();
  const p = z.object({
    id: z.string().uuid(), name: z.string().trim().min(1).max(80), kind: z.enum(["deposit", "full", "balance"]), percent: z.coerce.number().int().min(1).max(100), due_days: z.coerce.number().int().min(0).max(60),
    description: z.string().trim().min(1).max(3000), email_note: z.string().trim().max(600), branding_theme_id: theme,
  }).safeParse({
    id: f.get("id"), name: f.get("name"), kind: f.get("kind"), percent: f.get("percent") ?? 100, due_days: f.get("due_days"),
    description: f.get("description"), email_note: f.get("email_note") ?? "", branding_theme_id: f.get("branding_theme_id") ?? "",
  });
  if (!p.success) redirect("/admin/xero?x=invalid");
  const { id, ...row } = p.data;
  const { error } = await (await userClient()).from("invoice_templates").update({ ...row, active: f.get("active") === "on", updated_at: new Date().toISOString() }).eq("id", id);
  redirect(`/admin/xero?x=${error ? "invalid" : "saved"}`);
}

export async function addTemplate() {
  await manager();
  const sb = await userClient();
  const { data: base } = await sb.from("invoice_templates").select("*").eq("use_for", "standard").maybeSingle();
  const { error } = await sb.from("invoice_templates").insert({
    name: "New deposit template", kind: "deposit", percent: base?.percent ?? 20, due_days: base?.due_days ?? 2, sort: 50, active: false,
    description: base?.description ?? "{percent}% deposit for {service}\nBooking reference: {reference}", email_note: base?.email_note ?? "",
  });
  redirect(`/admin/xero?x=${error ? "invalid" : "added"}`);
}

export async function saveAccount(f: FormData) {
  await manager();
  const code = z.string().trim().min(1).max(20).parse(f.get("account"));
  await adminClient().from("xero_link").update({ sales_account_code: code }).eq("id", 1);
  redirect("/admin/xero?x=saved");
}

export async function checkNow() {
  await requireOffice();
  let x = "checked";
  try { await checkPayments(); await prepareReminders(); } catch (e) { await noteXeroError((e as Error).message); x = "problem"; }
  revalidatePath("/admin/bookings");
  redirect(`/admin/xero?x=${x}`);
}

/** Stops the website using Xero. Invoices already made stay in Xero. */
export async function disconnectXero() {
  await manager();
  const link = await getXeroLink();
  if (link) { await deleteXeroLink(); await revoke(link.refresh_token); }
  redirect("/admin/xero?x=disconnected");
}
