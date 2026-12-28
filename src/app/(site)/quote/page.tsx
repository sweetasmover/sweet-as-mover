import type { Metadata } from "next";
import { QuoteForm } from "./QuoteForm";
import { PricingProvider } from "@/components/PricingProvider";
import { getPricing } from "@/lib/getPricing";
import { startsInstant } from "@/lib/quotes/settings";
export const metadata: Metadata = { title: "Fixed Price quote" };
export default async function QuotePage() {
  const [cfg, instant] = await Promise.all([getPricing(), startsInstant("fixed")]);
  return (
    <PricingProvider cfg={cfg}>
      <QuoteForm startsInstant={instant} />
    </PricingProvider>
  );
}
