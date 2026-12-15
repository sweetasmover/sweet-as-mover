import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { syncAll } from "@/lib/google/calendar";

export const maxDuration = 60;

/**
 * Daily check (Vercel Cron, see vercel.json). Catches bookings that changed outside SAM Office,
 * such as holds that expired in the database. Vercel sends "Authorization: Bearer <CRON_SECRET>".
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET ?? "";
  const given = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  if (!secret || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const r = await syncAll();
  return NextResponse.json(r, { status: r.ok ? 200 : 500 });
}
