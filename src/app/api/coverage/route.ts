import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { checkCoverage } from "@/lib/quotes/settings";

const schema = z.object({
  type: z.enum(["fixed", "hourly", "helpers"]),
  addresses: z.array(z.string().max(300)).max(10),
  facts: z.object({
    volumeM3: z.number().min(0).max(10000).optional(), sameDay: z.boolean().optional(), access: z.boolean().optional(),
    heavy: z.boolean().optional(), highValue: z.boolean().optional(), unknownItems: z.boolean().optional(),
  }),
});

/** Tells the booking forms whether to show an instant price. The office's reasons and settings stay on the server. */
export async function POST(request: NextRequest) {
  // Only our own pages may use this (stops other sites spending our Google allowance).
  if (request.headers.get("sec-fetch-site") !== "same-origin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const p = schema.safeParse(await request.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const c = await checkCoverage(p.data.type, p.data.addresses, p.data.facts);
  return NextResponse.json({ instant: c.instant, far: c.far }, { headers: { "Cache-Control": "no-store" } });
}
