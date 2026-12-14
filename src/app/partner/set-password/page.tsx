import type { Metadata } from "next";
import { SetPasswordForm } from "@/app/admin/set-password/SetPasswordForm";

export const metadata: Metadata = { title: "Set password" };

export default function PartnerSetPasswordPage() {
  return <SetPasswordForm home="/partner/dashboard" homeLabel="Go to the partner portal" />;
}
