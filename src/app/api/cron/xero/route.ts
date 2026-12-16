import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { checkPayments } from "@/lib/xero/invoices";
import { prepareReminders } from "@/lib/xero/reminders";
import { hasXeroConfig, getXeroLink, noteXeroError, xeroAccess } from "@/lib/xero/client";

export const maxDuration = 60;

/** Daily payment check, then prepares balance reminders for the office to approve (Vercel Cron). Also keeps the Xero sign-in alive, which lapses after 60 days without use. */
export async function GET(request: NextRequest) {
  const expected = `Bearer ${process.env.CRON_SECRET ?? ""}`;
  const given = request.headers.get("authorization") ?? "";
  if (!process.env.CRON_SECRET || given.length !== expected.length || !timingSafeEqual(Buffer.from(given), Buffer.from(expected))) return NextResponse.json({ ok: false }, { status: 401 });
  if (!hasXeroConfig() || !(await getXeroLink())) return NextResponse.json({ ok: true, connected: false });
  try {
    await xeroAccess();
    const payments = await checkPayments(); // first, so nobody who has paid is offered a reminder
    return NextResponse.json({ ok: true, ...payments, reminders: await prepareReminders() });
  } catch (e) {
    await noteXeroError((e as Error).message);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
