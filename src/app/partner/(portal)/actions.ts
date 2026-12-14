"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { userClient } from "@/lib/supabase/server";
import { requirePartner } from "@/lib/partners/auth";

export async function acceptJob(formData: FormData) {
  const me = await requirePartner();
  if (me.status !== "approved") redirect("/partner/jobs?n=notapproved");
  const offer = z.string().uuid().parse(formData.get("offer"));
  const sb = await userClient();
  const { data, error } = await sb.rpc("accept_job_offer", { offer });
  if (error) redirect("/partner/jobs?n=error");
  redirect(data ? "/partner/my-jobs?n=accepted" : "/partner/jobs?n=taken");
}

export async function updateJob(formData: FormData) {
  await requirePartner();
  const offer = z.string().uuid().parse(formData.get("offer"));
  const next = z.enum(["in_progress", "completed"]).parse(formData.get("next"));
  const sb = await userClient();
  const { data, error } = await sb.rpc("update_my_job", { offer, next_status: next });
  if (error || !data) redirect("/partner/my-jobs?n=error");
  redirect(`/partner/my-jobs?n=${next === "in_progress" ? "started" : "completed"}`);
}

export async function partnerSignOut() {
  const sb = await userClient();
  await sb.auth.signOut();
  redirect("/partner/login");
}

export async function deleteMyDocument(formData: FormData) {
  await requirePartner();
  const id = z.string().uuid().parse(formData.get("id"));
  const sb = await userClient();
  const { data } = await sb.from("partner_documents").delete().eq("id", id).neq("status", "accepted").select("file_path");
  if (data?.[0]) await sb.storage.from("partner-docs").remove([data[0].file_path]);
  revalidatePath("/partner/documents");
}

export async function saveMyAlerts(formData: FormData) {
  await requirePartner();
  const sb = await userClient();
  await sb.rpc("update_my_alerts", { email_on: formData.get("email") === "on", sms_on: formData.get("sms") === "on" });
  redirect("/partner/account?n=alerts");
}
