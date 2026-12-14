import type { Metadata } from "next";
import { HourlyForm } from "./HourlyForm";
export const metadata: Metadata = { title: "Hourly Rate" };
export default function HourlyPage() {
  return <HourlyForm />;
}
