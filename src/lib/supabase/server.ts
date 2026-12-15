import "server-only";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { createServerClient } from "@supabase/ssr";
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./env";

/** Client acting as the signed-in user (RLS applies). */
export async function userClient() {
  const store = await cookies();
  // Supabase reads the clock (token expiry checks). With partial prefetching, cookies can resolve while
  // Next.js is prerendering, so wait for the real request before any of that runs. No-op during a request.
  await io();
  return createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // called from a Server Component: cookies are refreshed by the proxy instead
        }
      },
    },
  });
}
