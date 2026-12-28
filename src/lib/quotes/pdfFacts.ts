import { formatNZDate } from "../dates";
import { nzDateOf } from "../admin/nzTime";
import type { PdfInfo } from "./pdf";
import type { OfferRow } from "./server";

export const pdfFacts = (o: OfferRow, office: PdfInfo["office"], siteUrl: string): PdfInfo => ({
  option: o.option_no, version: o.version, draft: !o.sent_at, office, termsUrl: `${siteUrl.replace(/\/$/, "")}/terms`,
  ...(o.responded_at && o.status !== "declined" ? { acceptedOn: formatNZDate(nzDateOf(o.responded_at)), acceptedBy: o.response_name ?? "" } : {}),
});
