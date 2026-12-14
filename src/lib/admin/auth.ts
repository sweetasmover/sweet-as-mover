import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { userClient } from "@/lib/supabase/server";
import { hasSupabase } from "@/lib/supabase/env";

export type StaffRole = "owner" | "admin" | "office" | "driver" | "contractor";
export type StaffSession = { userId: string; email: string; staffId: string; name: string; role: StaffRole };

/**
 * Returns the signed-in office staff member or redirects. Every admin page and action calls this.
 * Cached per request, so the layout and page share one check. The sign-in token is verified locally
 * (getClaims with the project's signing keys) instead of a network round trip on every call.
 */
export const requireOffice = cache(async (): Promise<StaffSession> => {
  if (!hasSupabase()) redirect("/admin/login?e=setup");
  const sb = await userClient();
  const { data, error } = await sb.auth.getClaims();
  const claims = data?.claims;
  if (error || !claims?.sub) redirect("/admin/login");
  // A temporary password must be replaced before using the dashboard.
  // The token can be up to an hour old, so confirm with the server before forcing the change.
  if ((claims.user_metadata as Record<string, unknown> | undefined)?.must_change_password) {
    const { data: fresh } = await sb.auth.getUser();
    if (fresh.user?.user_metadata?.must_change_password) redirect("/admin/set-password");
  }
  const { data: staff } = await sb.from("staff").select("*").eq("user_id", claims.sub).maybeSingle();
  if (staff && staff.pending) redirect("/admin/login?e=pending");
  if (!staff || !staff.active || !["owner", "admin", "office"].includes(staff.role)) redirect("/admin/login?e=noaccess");
  return { userId: claims.sub, email: String(claims.email ?? ""), staffId: staff.id, name: staff.full_name, role: staff.role as StaffRole };
});
