// Emails the office sends a customer from a booking. Pure (no network), so they can be tested and previewed.
import { formatNZDate } from "./dates";
import { layout, oneLine, type BuiltEmail, type Row } from "./emailLayout";
import { formatNZD } from "./settings";
import { includesText, type InvoiceFacts, type InvoiceKind } from "./xero/invoice";

type Office = { phone: string };
const STOP = { pickup: "From", dropoff: "To", job: "Address" } as Record<string, string>;
const hello = (name: string) => `Hi ${oneLine(name).split(" ")[0] || "there"}`;
const jobRows = (f: InvoiceFacts): Row[] => [
  ["Reference", f.reference],
  ["Date", f.moveDate ? `${formatNZDate(f.moveDate)}${f.startTime ? `, ${f.startTime}` : ""}` : "To be confirmed"],
  ...f.stops.map((s): Row => [STOP[s.kind] ?? "Address", oneLine(s.address)]),
  ["Job", f.agreed ? oneLine(f.agreed.includes.replace(/\n+/g, ", ")) : includesText(f.service, f.details)],
];
const foot = (o: Office) => `Questions or changes? Reply to this email or call ${o.phone}. Sweet as Mover, Christchurch.`;

export function bookingConfirmed(name: string, f: InvoiceFacts, paidCents: number, o: Office): BuiltEmail {
  const left = f.totalCents == null ? null : Math.max(f.totalCents - paidCents, 0);
  const hourly = f.agreed ? f.agreed.hourly : f.service !== "fixed";
  return {
    subject: `Your booking is confirmed (${f.reference})`,
    ...layout({
      heading: "Your booking is confirmed",
      intro: `${hello(name)}, ${paidCents > 0 ? "we've received your payment and " : ""}you're booked in. Here are the details.`,
      rows: [...jobRows(f),
        [hourly ? "Estimate" : "Price", f.totalCents == null ? "As agreed with you" : `${formatNZD(f.totalCents)} including GST`],
        ["Paid", paidCents > 0 ? formatNZD(paidCents) : ""], ["Left to pay", paidCents > 0 && left != null ? `${formatNZD(left)}${hourly && left > 0 ? " (estimate)" : ""}` : ""]],
      box: { title: "Before we arrive", lines: ["Keep the driveway or parking space clear if you can.", "Tell us about any new items or access changes.", ...(hourly ? ["The final amount is based on the actual time worked."] : [])] },
      footer: foot(o),
    }),
  };
}

export function invoiceEmail(name: string, f: InvoiceFacts, i: { kind: InvoiceKind; amountCents: number; dueDate: string; number: string | null; url: string | null; note: string }, o: Office): BuiltEmail {
  const what = i.kind === "deposit" ? "deposit" : i.kind === "full" ? "payment" : "balance";
  const upFront = i.kind !== "balance";
  return {
    subject: upFront ? `${what === "deposit" ? "Deposit" : "Payment"} needed to confirm your booking (${f.reference})` : `Your invoice from Sweet as Mover (${f.reference})`,
    ...layout({
      heading: upFront ? "One step to confirm your booking" : "Your invoice is ready",
      intro: `${hello(name)}, ${upFront ? `please pay the ${what} of ${formatNZD(i.amountCents)} by ${formatNZDate(i.dueDate)} to confirm your booking.` : `the balance for your move is ${formatNZD(i.amountCents)}, due ${formatNZDate(i.dueDate)}.`}${i.note.trim() ? ` ${oneLine(i.note)}` : ""}`,
      button: i.url ? { label: "View invoice", url: i.url } : undefined,
      rows: [["Invoice", i.number ?? ""], ["Amount", `${formatNZD(i.amountCents)} including GST`], ["Due", formatNZDate(i.dueDate)], ...jobRows(f), ["Total price", f.totalCents != null ? `${formatNZD(f.totalCents)} including GST` : ""]],
      box: { title: "How to pay", lines: ["Payment details are on the invoice.", `Please use ${i.number ?? f.reference} as the payment reference.`, ...(upFront ? ["We'll email you once your booking is confirmed."] : [])] },
      footer: foot(o),
    }),
  };
}

/** A reminder for an unpaid balance. Only sent after the office approves it. */
export function balanceReminder(name: string, f: InvoiceFacts, i: { leftCents: number; paidCents: number; dueDate: string; number: string | null; url: string | null; note: string }, o: Office): BuiltEmail {
  return {
    subject: `Payment reminder: ${formatNZD(i.leftCents)} for your move (${f.reference})`,
    ...layout({
      heading: "Payment reminder",
      intro: `${hello(name)}, this is a friendly reminder that ${formatNZD(i.leftCents)} for your move was due on ${formatNZDate(i.dueDate)}.${i.note.trim() ? ` ${oneLine(i.note)}` : ""}`,
      button: i.url ? { label: "View invoice", url: i.url } : undefined,
      rows: [["Invoice", i.number ?? ""], ["Left to pay", `${formatNZD(i.leftCents)} including GST`], ["Paid so far", i.paidCents > 0 ? formatNZD(i.paidCents) : ""], ["Was due", formatNZDate(i.dueDate)], ...jobRows(f)],
      box: { title: "How to pay", lines: ["Payment details are on the invoice.", `Please use ${i.number ?? f.reference} as the payment reference.`] },
      footer: foot(o),
    }),
  };
}
