import { requirePartner } from "@/lib/partners/auth";
import { loadPartnerOffers } from "@/lib/partners/queries";
import { newJobCount } from "@/lib/partners/summary";
import { PartnerShell } from "@/components/partner/PartnerShell";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  const me = requirePartner();
  const name = me.then((p) => p.businessName);
  const newJobs = me.then(async (p) => (p.status === "approved" ? newJobCount(await loadPartnerOffers(), p.jobsSeenAt) : 0)).catch(() => 0);
  return <PartnerShell name={name} newJobs={newJobs}>{children}</PartnerShell>;
}
