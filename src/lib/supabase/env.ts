// Supports both the Vercel–Supabase integration names and the newer key names.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL ?? "";
export const SUPABASE_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? process.env.SUPABASE_ANON_KEY ?? "";
export const hasSupabase = () => Boolean(SUPABASE_URL && SUPABASE_PUBLIC_KEY);

/** Live bookings stay OFF until the owner approves launch. Only "true" switches them on. */
export const LIVE_BOOKINGS = process.env.LIVE_BOOKINGS === "true";
