"use server";
import { redirect } from "next/navigation";
import { requireOffice } from "@/lib/admin/auth";
import { deleteLink, getLink, revokeToken, syncAll } from "@/lib/google/calendar";

/** Re-check every confirmed booking against the Google calendar. Any office staff member can run it. */
export async function syncNow() {
  await requireOffice();
  const r = await syncAll();
  redirect(r.ok ? `/admin/calendar/google?g=synced&n=${r.added}&r=${r.removed}` : "/admin/calendar/google?g=syncfail");
}

/** Stop posting to Google. The calendar and its events stay in Google until someone deletes them there. */
export async function disconnect() {
  const me = await requireOffice();
  if (!["owner", "admin"].includes(me.role)) redirect("/admin/calendar/google?g=role");
  const link = await getLink();
  if (link) {
    await deleteLink();
    await revokeToken(link.refresh_token);
  }
  redirect("/admin/calendar/google?g=disconnected");
}
