export const statusLabels: Record<string, string> = {
  request: "New request", needs_review: "Needs review", quoted: "Quoted", held: "Held (awaiting deposit)",
  confirmed: "Confirmed", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled", expired: "Expired",
};
export const statusColors: Record<string, string> = {
  request: "bg-blue-100 text-blue-900", needs_review: "bg-amber-100 text-amber-900", quoted: "bg-purple-100 text-purple-900",
  held: "bg-orange-100 text-orange-900", confirmed: "bg-green-100 text-green-900", in_progress: "bg-teal-100 text-teal-900",
  completed: "bg-neutral-200 text-neutral-800", cancelled: "bg-red-100 text-red-900", expired: "bg-neutral-100 text-neutral-600",
};
export const serviceLabels: Record<string, string> = { fixed: "Fixed price", hourly: "Hourly", helpers: "Helper hire", enquiry: "Enquiry" };
export const ALL_STATUSES = Object.keys(statusLabels);
