import type { Metadata } from "next";
import { HourlyForm } from "./HourlyForm";
import { PricingProvider } from "@/components/PricingProvider";
import { getPricing } from "@/lib/getPricing";
import { startsInstant } from "@/lib/quotes/settings";
export const metadata: Metadata = { title: "Hourly Rate" };
export default async function HourlyPage() {
  const [cfg, instant] = await Promise.all([getPricing(), startsInstant("hourly")]);
  return (
    <PricingProvider cfg={cfg}>
      <HourlyForm startsInstant={instant} />
    </PricingProvider>
  );
}
