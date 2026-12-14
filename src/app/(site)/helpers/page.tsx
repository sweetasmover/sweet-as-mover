import type { Metadata } from "next";
import { HelperForm } from "./HelperForm";
import { PricingProvider } from "@/components/PricingProvider";
import { getPricing } from "@/lib/getPricing";
export const metadata: Metadata = { title: "Helper Hire" };
export default async function HelpersPage() {
  const cfg = await getPricing();
  return (
    <PricingProvider cfg={cfg}>
      <HelperForm />
    </PricingProvider>
  );
}
