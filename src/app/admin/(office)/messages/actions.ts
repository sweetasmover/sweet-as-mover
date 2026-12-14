"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";

export async function setMessageStatus(f: FormData) {
  await requireOffice();
  const id = z.string().uuid().parse(f.get("id"));
  const status = z.enum(["new", "read", "replied", "spam"]).parse(f.get("status"));
  const sb = await userClient();
  await sb.from("contact_messages").update({ status }).eq("id", id);
  revalidatePath("/admin/messages");
}
