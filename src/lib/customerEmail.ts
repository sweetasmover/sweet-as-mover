// Builds the "we've received your request" email for the customer. Pure (no network), so it can be tested on its own.
import type { RequestInput } from "./booking/schema";
import { jobText, layout, oneLine, routeRows, whenText, type BuiltEmail } from "./emailLayout";
import { formatNZD } from "./settings";

/**
 * Anyone can type any email address into the form, so this email must not be usable for sending someone a message
 * or a link: notes are never included, the name is used only if it looks like one, and web addresses are dropped.
 */
const firstName = (name: string) => oneLine(name).match(/^[\p{L}\p{M}'’-]{1,30}(?=\s|$)/u)?.[0] ?? "";
const looksLikeLink = (s: string) => /:\/\/|www\.|@|[a-z0-9-]\.[a-z]{2,}/i.test(s);

export function customerReceipt(
  b: { reference: string; totalCents: number | null; itemCount?: number; priceNote: string },
  r: RequestInput, office: { phone: string; email: string },
): BuiltEmail {
  const name = firstName(r.contact.name);
  const price = b.totalCents == null ? "We'll confirm your price" : `${formatNZD(b.totalCents)}${b.priceNote ? ` (${b.priceNote})` : ""}`;
  return {
    subject: `We've received your request (${b.reference})`,
    ...layout({
      heading: "Thanks, we've received your request",
      intro: `Hi${name ? ` ${name}` : ""}, here's what you sent us. It isn't a confirmed booking yet.`,
      rows: [
        ["Reference", b.reference], ["Date", whenText(r.when)],
        ...routeRows(r).map(([k, v]): [string, string] => [k, looksLikeLink(v) ? "As entered on the form" : v.slice(0, 160)]),
        ["Job", jobText(r, b.itemCount)], ["Estimate", price],
      ],
      box: { title: "What happens next", lines: ["We'll contact you to confirm the price and date.", "Your booking is only confirmed once you hear from us.", "Please don't pay anything yet."] },
      footer: `Need to change something? Reply to this email or call ${office.phone}. If you didn't ask for this, you can ignore it or let us know at ${office.email}. Sweet as Mover, Christchurch.`,
    }),
  };
}
