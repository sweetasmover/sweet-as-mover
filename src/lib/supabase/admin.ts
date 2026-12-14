import "server-only";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_URL } from "./env";

const SERVICE_KEY = (process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim().replace(/^["']|["']$/g, "");

export const hasServiceKey = () => Boolean(SUPABASE_URL && SERVICE_KEY);

/** Server-only client that bypasses RLS. Never import from client components. */
export function adminClient() {
  if (!hasServiceKey()) throw new Error("Supabase service key is not configured");
  return createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
}
