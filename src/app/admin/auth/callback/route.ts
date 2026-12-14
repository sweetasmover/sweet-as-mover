import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { userClient } from "@/lib/supabase/server";

const OTP_TYPES = ["recovery", "email", "magiclink", "signup", "invite", "email_change"];

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const code = sp.get("code");
  const tokenHash = sp.get("token_hash");
  const type = sp.get("type");
  const nextParam = sp.get("next") ?? "/admin";
  // Only ever send people to a page inside the dashboard or partner portal.
  const next = /^\/(admin|partner)(\/[a-z0-9/-]*)?$/.test(nextParam) ? nextParam : "/admin";
  const sb = await userClient();
  // token_hash links work in any browser (e.g. opened from the Gmail or Google app), unlike code links
  // which only work in the browser that asked for the email.
  if (tokenHash && type && OTP_TYPES.includes(type)) {
    const { error } = await sb.auth.verifyOtp({ token_hash: tokenHash, type: type as EmailOtpType });
    if (!error) return NextResponse.redirect(new URL(type === "recovery" && !next.endsWith("set-password") ? (next.startsWith("/partner") ? "/partner/set-password" : "/admin/set-password") : next, request.url));
  } else if (code) {
    const { error } = await sb.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }
  return NextResponse.redirect(new URL(next.startsWith("/partner") ? "/partner/login?e=link" : "/admin/login?e=link", request.url));
}
