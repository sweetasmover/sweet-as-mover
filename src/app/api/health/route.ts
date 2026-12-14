import { connection } from "next/server";
import { adminClient, hasServiceKey } from "@/lib/supabase/admin";
import { hasSupabase, LIVE_BOOKINGS } from "@/lib/supabase/env";

// Minimal status check: no customer data, just whether the server can reach the database.
export async function GET() {
  await connection();
  let database = "not configured";
  let detail: string | undefined;
  if (hasServiceKey()) {
    const { error } = await adminClient().from("price_settings").select("id", { head: true, count: "exact" });
    database = error ? "error" : "connected";
    if (error) detail = `${error.code ?? ""} ${error.message ?? ""}`.slice(0, 160);
  }
  return Response.json({ publicKeys: hasSupabase(), database, detail, liveBookings: LIVE_BOOKINGS });
}
