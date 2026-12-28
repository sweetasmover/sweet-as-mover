import { SITE_URL } from "@/lib/email";
import { getSite } from "@/lib/getSite";
import { pdfResponse, quotePdf } from "@/lib/quotes/pdf";
import { pdfFacts } from "@/lib/quotes/pdfFacts";
import { offerByToken, quoteUrl } from "@/lib/quotes/server";

export async function GET(_: Request, { params }: RouteContext<"/quotation/[token]/pdf">) {
  const { token } = await params;
  const p = await offerByToken(token);
  if (!p || ["revised", "cancelled"].includes(p.row.status)) return new Response("This quotation is no longer available.", { status: 404 });
  const site = await getSite();
  return pdfResponse(await quotePdf(p.row.offer, { ...pdfFacts(p.row, site, SITE_URL), link: ["sent", "viewed"].includes(p.row.status) ? quoteUrl(token) : undefined }), p.row.offer.reference, p.row.option_no);
}
