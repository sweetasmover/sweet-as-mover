import type { Metadata } from "next";
import { QuoteForm } from "./QuoteForm";
export const metadata: Metadata = { title: "Fixed Price quote" };
export default function QuotePage() {
  return <QuoteForm />;
}
