import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";
export const metadata: Metadata = { title: "Fixed price quote" };
export default function QuotePage() {
  return <ComingSoon title="Fixed price quote" />;
}
