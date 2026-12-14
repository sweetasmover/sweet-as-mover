import { connection } from "next/server";
import { adminClient, hasServiceKey } from "@/lib/supabase/admin";
import { hasSupabase, LIVE_BOOKINGS } from "@/lib/supabase/env";

// Minimal status check: no customer data, just whether the server can reach the database.
export async function GET() {
  await connection();
  let database = "not configured";
  if (hasServiceKey()) {
    const { error } = await adminClient().from("price_settings").select("id", { head: true, count: "exact" });
    database = error ? "error" : "connected";
  }
  return Response.json({ publicKeys: hasSupabase(), database, liveBookings: LIVE_BOOKINGS });
}
