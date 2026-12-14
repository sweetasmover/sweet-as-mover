import type { Metadata } from "next";
import { QuoteForm } from "./QuoteForm";
import { PricingProvider } from "@/components/PricingProvider";
import { getPricing } from "@/lib/getPricing";
export const metadata: Metadata = { title: "Fixed Price quote" };
export default async function QuotePage() {
  const cfg = await getPricing();
  return (
    <PricingProvider cfg={cfg}>
      <QuoteForm />
    </PricingProvider>
  );
}
