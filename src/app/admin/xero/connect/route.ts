import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import { authUrl, hasXeroConfig } from "@/lib/xero/client";

/** Starts the Xero sign-in. Owner or admin only. */
export async function GET(request: NextRequest) {
  const me = await requireOffice();
  const back = (x: string) => NextResponse.redirect(new URL(`/admin/xero?x=${x}`, request.url));
  if (!["owner", "admin"].includes(me.role)) return back("role");
  if (!hasXeroConfig()) return back("setup");
  const state = randomBytes(24).toString("base64url");
  const res = NextResponse.redirect(authUrl(new URL("/admin/xero/callback", request.url).toString(), state));
  res.cookies.set("sam_xero_state", state, { httpOnly: true, secure: request.nextUrl.protocol === "https:", sameSite: "lax", path: "/admin/xero", maxAge: 600 });
  return res;
}
