export const REGIONS = ["Christchurch", "Auckland", "Wellington", "Hamilton", "Tauranga", "Dunedin", "Queenstown", "Nelson", "Other regions", "Nationwide", "Inter-island"];
export const SERVICES = ["Residential moving", "Commercial moving", "Single-item delivery", "Shared loads", "Backloads", "Packing services", "Labour-only assistance", "Furniture assembly", "Storage", "Long-distance transport"];
export const VEHICLE_TYPES = ["Box truck", "Furniture truck", "Truck with tail lift", "Van", "Ute and trailer", "Other"];

export const partnerStatusLabels: Record<string, string> = {
  submitted: "Application submitted", under_review: "Under review", info_required: "Information required",
  approved: "Approved", suspended: "Suspended", declined: "Declined",
};
export const partnerStatusHelp: Record<string, string> = {
  submitted: "Thanks for applying. We'll review your application soon.",
  under_review: "We're checking your details and documents.",
  info_required: "We need a bit more information from you. See the note below.",
  approved: "You're approved and can accept jobs.",
  suspended: "Your account is temporarily restricted. Please contact us.",
  declined: "Unfortunately your application wasn't successful this time.",
};
export const partnerStatusTone: Record<string, string> = {
  submitted: "bg-blue-50 text-blue-700 ring-blue-600/20", under_review: "bg-violet-50 text-violet-700 ring-violet-600/20",
  info_required: "bg-amber-50 text-amber-800 ring-amber-600/30", approved: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  suspended: "bg-orange-50 text-orange-800 ring-orange-600/30", declined: "bg-red-50 text-red-700 ring-red-600/20",
};
export const ALL_PARTNER_STATUSES = Object.keys(partnerStatusLabels);

export const jobTypeLabels: Record<string, string> = { fixed: "Fixed price", labour: "Labour only", backload: "Backload", single_item: "Single item" };
export const offerStatusLabels: Record<string, string> = { open: "Open", assigned: "Assigned", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled" };

export const DOC_TYPES: Record<string, string> = {
  driver_licence: "Driver licence", insurance: "Insurance certificate", vehicle_registration: "Vehicle registration",
  wof_cof: "WOF or COF", nzbn_gst: "NZBN or GST details", other: "Other",
};
export const docStatusLabels: Record<string, string> = { pending: "Waiting for review", accepted: "Accepted", rejected: "Needs replacing" };
export const docStatusTone: Record<string, string> = {
  pending: "bg-sky-50 text-sky-800", accepted: "bg-emerald-50 text-emerald-700", rejected: "bg-red-50 text-red-700",
};
export const DOC_ACCEPT = "application/pdf,image/jpeg,image/png,image/heic,image/heif,image/webp";
export const DOC_MAX_BYTES = 10 * 1024 * 1024;
