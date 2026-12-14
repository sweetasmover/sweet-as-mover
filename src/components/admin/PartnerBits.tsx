import { offerStatusLabels, partnerStatusLabels, partnerStatusTone } from "@/lib/partners/constants";

export function PartnerStatusBadge({ status }: { status: string }) {
  return <span className={`rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${partnerStatusTone[status] ?? "bg-slate-50 text-slate-600 ring-slate-300"}`}>{partnerStatusLabels[status] ?? status}</span>;
}

const offerTone: Record<string, string> = {
  open: "bg-sky-50 text-brand-blue ring-sky-600/20", assigned: "bg-violet-50 text-violet-700 ring-violet-600/20",
  in_progress: "bg-amber-50 text-amber-800 ring-amber-600/30", completed: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  cancelled: "bg-slate-100 text-slate-600 ring-slate-400/20",
};
export function OfferStatusBadge({ status }: { status: string }) {
  return <span className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${offerTone[status] ?? ""}`}>{offerStatusLabels[status] ?? status}</span>;
}
