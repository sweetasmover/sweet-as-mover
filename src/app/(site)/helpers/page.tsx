import type { Metadata } from "next";
import { HelperForm } from "./HelperForm";
import { PricingProvider } from "@/components/PricingProvider";
import { getPricing } from "@/lib/getPricing";
import { startsInstant } from "@/lib/quotes/settings";
export const metadata: Metadata = { title: "Helper Hire" };
export default async function HelpersPage() {
  const [cfg, instant] = await Promise.all([getPricing(), startsInstant("helpers")]);
  return (
    <PricingProvider cfg={cfg}>
      <HelperForm startsInstant={instant} />
    </PricingProvider>
  );
}
