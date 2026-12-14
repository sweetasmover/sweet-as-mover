import type { Metadata } from "next";
import { HelperForm } from "./HelperForm";
export const metadata: Metadata = { title: "Helper Hire" };
export default function HelpersPage() {
  return <HelperForm />;
}
