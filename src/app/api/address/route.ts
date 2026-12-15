import { NextResponse, type NextRequest } from "next/server";

/**
 * NZ address suggestions for the booking forms (Google Places Autocomplete, New).
 * The key stays on the server. Only the suggestion text is requested, so no Place Details calls are billed.
 * Without GOOGLE_MAPS_API_KEY this answers { off: true } and the address box works as a plain text field.
 */
const CHRISTCHURCH = { latitude: -43.532, longitude: 172.636 };

export async function GET(request: NextRequest) {
  const key = process.env.GOOGLE_MAPS_API_KEY;
  if (!key) return NextResponse.json({ off: true, suggestions: [] });
  // Only our own pages may use this (stops other sites spending our Google allowance).
  if (request.headers.get("sec-fetch-site") !== "same-origin") return NextResponse.json({ suggestions: [] }, { status: 403 });

  const q = (request.nextUrl.searchParams.get("q") ?? "").trim();
  const session = request.nextUrl.searchParams.get("s") ?? "";
  if (q.length < 3 || q.length > 200) return NextResponse.json({ suggestions: [] });

  try {
    const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": "suggestions.placePrediction.text.text" },
      body: JSON.stringify({
        input: q,
        includedRegionCodes: ["nz"],
        languageCode: "en-NZ",
        locationBias: { circle: { center: CHRISTCHURCH, radius: 50000 } },
        ...(/^[\w-]{8,64}$/.test(session) ? { sessionToken: session } : {}),
      }),
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) {
      console.error("address lookup failed", res.status);
      return NextResponse.json({ suggestions: [] });
    }
    const data = (await res.json()) as { suggestions?: { placePrediction?: { text?: { text?: string } } }[] };
    const suggestions = (data.suggestions ?? [])
      .map((x) => x.placePrediction?.text?.text?.replace(/, New Zealand$/, ""))
      .filter((t): t is string => !!t)
      .slice(0, 5);
    return NextResponse.json({ suggestions }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ suggestions: [] });
  }
}
