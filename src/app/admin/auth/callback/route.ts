import { NextResponse, type NextRequest } from "next/server";
import { userClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const nextParam = request.nextUrl.searchParams.get("next") ?? "/admin";
  // Only ever send people to a page inside the dashboard.
  const next = /^\/(admin|partner)(\/[a-z0-9/-]*)?$/.test(nextParam) ? nextParam : "/admin";
  if (code) {
    const sb = await userClient();
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.redirect(new URL(next.startsWith("/partner") ? "/partner/login?e=link" : "/admin/login?e=link", request.url));
}
