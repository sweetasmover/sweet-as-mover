import { connection } from "next/server";
import { adminClient, hasServiceKey } from "@/lib/supabase/admin";
import { hasSupabase, LIVE_BOOKINGS } from "@/lib/supabase/env";

// Minimal status check: no customer data, just whether the server can reach the database.
export async function GET() {
  await connection();
  let database = "not configured";
  let detail: string | undefined;
  if (hasServiceKey()) {
    const { error, status } = await adminClient().from("price_settings").select("id").limit(1);
    database = error ? "error" : "connected";
    if (error) detail = `HTTP ${status} ${error.code ?? ""} ${error.message ?? ""}`.slice(0, 160);
  }
  const raw = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  // Shape only (never the key itself), to help diagnose copy/paste problems.
  const keyShape = raw ? { prefix: raw.trim().slice(0, 10), length: raw.trim().length } : null;
  return Response.json({ publicKeys: hasSupabase(), database, detail, keyShape, liveBookings: LIVE_BOOKINGS });
}
