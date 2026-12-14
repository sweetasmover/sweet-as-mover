"use client";
import { createContext, useContext } from "react";
import { DEFAULT_PRICING, type PricingConfig } from "@/lib/pricingConfig";

const Ctx = createContext<PricingConfig>(DEFAULT_PRICING);
export const usePricing = () => useContext(Ctx);
export function PricingProvider({ cfg, children }: { cfg: PricingConfig; children: React.ReactNode }) {
  return <Ctx.Provider value={cfg}>{children}</Ctx.Provider>;
}
