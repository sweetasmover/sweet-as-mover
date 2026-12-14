import { requirePartner } from "@/lib/partners/auth";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const name = requirePartner().then((p) => p.businessName);
  return <PartnerShell name={name}>{children}</PartnerShell>;
}
