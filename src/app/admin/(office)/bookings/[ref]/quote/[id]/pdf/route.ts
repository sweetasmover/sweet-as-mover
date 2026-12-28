import { requireOffice } from "@/lib/admin/auth";
import { SITE_URL } from "@/lib/email";
import { getSite } from "@/lib/getSite";
import { quotePdf, pdfResponse } from "@/lib/quotes/pdf";
import { buildOffer, loadBookingForQuote, loadOffer, quoteUrl } from "@/lib/quotes/server";
import { pdfFacts } from "@/lib/quotes/pdfFacts";
import { getQuoteSettings } from "@/lib/quotes/settings";

export async function GET(_: Request, { params }: RouteContext<"/admin/bookings/[ref]/quote/[id]/pdf">) {
  const [me, { id }] = await Promise.all([requireOffice(), params]);
  const o = /^[0-9a-f-]{36}$/.test(id) ? await loadOffer(id) : null;
  const b = o && await loadBookingForQuote({ id: o.booking_id });
  if (!o || !b) return new Response("Not found", { status: 404 });
  const [{ general }, site] = await Promise.all([getQuoteSettings(), getSite()]);
  const offer = o.offer ?? buildOffer(o.input, b, general, me);
  return pdfResponse(await quotePdf(offer, { ...pdfFacts(o, site, SITE_URL), link: o.token && ["sent", "viewed"].includes(o.status) ? quoteUrl(o.token) : undefined }), b.reference, o.option_no);
}
