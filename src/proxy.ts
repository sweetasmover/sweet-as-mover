import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { safeNext } from "@/lib/admin/next";
import { SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "@/lib/supabase/env";

// Keeps the staff sign-in session fresh on admin pages. Authorisation is checked again in each page and action.
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  if (!SUPABASE_URL || !SUPABASE_PUBLIC_KEY) return response;
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLIC_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  // getClaims verifies the token locally and refreshes it when it has expired.
  const { data } = await supabase.auth.getClaims();
  const path = request.nextUrl.pathname;
  // The login page and the sign-in callback must stay reachable while signed out.
  const isPublic = path === "/admin/login" || path.startsWith("/admin/auth/") || path === "/partner/login";
  if (!data?.claims && path.startsWith("/admin") && !isPublic) {
    // Remember the page (e.g. a booking opened from an email), so signing in carries on to it.
    const next = request.method === "GET" ? safeNext(path + request.nextUrl.search) : null;
    return NextResponse.redirect(new URL(next ? `/admin/login?next=${encodeURIComponent(next)}` : "/admin/login", request.url));
  }
  if (!data?.claims && path.startsWith("/partner") && !isPublic) {
    return NextResponse.redirect(new URL("/partner/login", request.url));
  }
  return response;
}

export const config = { matcher: ["/admin/:path*", "/partner/:path*"] };
