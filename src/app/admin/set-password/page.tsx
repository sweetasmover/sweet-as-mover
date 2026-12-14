import type { Metadata } from "next";
import { SetPasswordForm } from "./SetPasswordForm";

export const metadata: Metadata = { title: "Set password", robots: { index: false } };

export default function SetPasswordPage() {
  return <SetPasswordForm />;
}
