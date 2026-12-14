import "server-only";
import { redirect } from "next/navigation";
import { userClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/env";

export type StaffRole = "owner" | "admin" | "office" | "driver" | "contractor";
export type StaffSession = { userId: string; email: string; staffId: string; name: string; role: StaffRole };

/** Returns the signed-in office staff member or redirects. Every admin page and action calls this. */
export async function requireOffice(): Promise<StaffSession> {
  if (!hasSupabase()) redirect("/admin/login?e=setup");
  const sb = await userClient();
  const { data: u } = await sb.auth.getUser();
  if (!u.user) redirect("/admin/login");
  // A temporary password must be replaced before using the dashboard.
  if (u.user.user_metadata?.must_change_password) redirect("/admin/set-password");
  const { data: staff } = await sb.from("staff").select("*").eq("user_id", u.user.id).maybeSingle();
  if (staff && staff.pending) redirect("/admin/login?e=pending");
  if (!staff || !staff.active || !["owner", "admin", "office"].includes(staff.role)) redirect("/admin/login?e=noaccess");
  return { userId: u.user.id, email: u.user.email ?? "", staffId: staff.id, name: staff.full_name, role: staff.role as StaffRole };
}
