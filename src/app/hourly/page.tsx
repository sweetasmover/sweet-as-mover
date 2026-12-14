import type { Metadata } from "next";
import { HourlyForm } from "./HourlyForm";
import { PricingProvider } from "@/components/PricingProvider";
import { getPricing } from "@/lib/getPricing";
export const metadata: Metadata = { title: "Hourly Rate" };
export default async function HourlyPage() {
  const cfg = await getPricing();
  return (
    <PricingProvider cfg={cfg}>
      <HourlyForm />
    </PricingProvider>
  );
}
