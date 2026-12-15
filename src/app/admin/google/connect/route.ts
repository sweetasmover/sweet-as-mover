import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import { authUrl, hasGoogleConfig } from "@/lib/google/calendar";

/** Starts Google sign-in for the company calendar. Owner or admin only. */
export async function GET(request: NextRequest) {
  const me = await requireOffice();
  const back = new URL("/admin/calendar/google", request.url);
  if (!["owner", "admin"].includes(me.role)) return NextResponse.redirect(new URL("?g=role", back));
  if (!hasGoogleConfig()) return NextResponse.redirect(new URL("?g=setup", back));
  const state = randomBytes(24).toString("base64url");
  const res = NextResponse.redirect(authUrl(new URL("/admin/google/callback", request.url).toString(), state));
  res.cookies.set("sam_gcal_state", state, { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", path: "/admin/google", maxAge: 600 });
  return res;
}
