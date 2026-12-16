import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { requireOffice } from "@/lib/admin/auth";
import { exchangeCode, hasXeroConfig, pickedOrganisation, saveXeroLink } from "@/lib/xero/client";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/** Xero sends the office back here after sign-in. */
export async function GET(request: NextRequest) {
  const me = await requireOffice();
  const page = (x: string) => {
    const res = NextResponse.redirect(new URL(`/admin/xero?x=${x}`, request.url));
    res.cookies.set("sam_xero_state", "", { path: "/admin/xero", maxAge: 0 });
    return res;
  };
  if (!["owner", "admin"].includes(me.role)) return page("role");
  if (!hasXeroConfig()) return page("setup");
  const sp = request.nextUrl.searchParams;
  const state = request.cookies.get("sam_xero_state")?.value ?? "";
  if (!state || !same(state, sp.get("state") ?? "")) return page("expired");
  if (sp.get("error")) return page("cancelled");
  const code = sp.get("code");
  if (!code) return page("failed");
  try {
    const t = await exchangeCode(code, new URL("/admin/xero/callback", request.url).toString());
    if (!t.access_token || !t.refresh_token) return page("failed");
    const org = await pickedOrganisation(t.access_token);
    if (!org) return page("org");
    await saveXeroLink(t, org, { id: me.userId, name: me.name });
    return page("connected");
  } catch (e) {
    console.error("Xero connect failed", (e as Error).message);
    return page("failed");
  }
}
