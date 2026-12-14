import type { OvBooking } from "./overview";

export const TABS = [
  { key: "all", label: "All" },
  { key: "new", label: "New" },
  { key: "quoted", label: "Quoted" },
  { key: "held", label: "Awaiting deposit" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "closed", label: "Cancelled" },
] as const;
export type TabKey = (typeof TABS)[number]["key"];

export function inTab(b: Pick<OvBooking, "status" | "move_date">, tab: string, today: string): boolean {
  switch (tab) {
    case "new": return b.status === "request" || b.status === "needs_review";
    case "quoted": return b.status === "quoted";
    case "held": return b.status === "held";
    case "upcoming": return (b.status === "confirmed" || b.status === "in_progress") && (!b.move_date || b.move_date >= today);
    case "completed": return b.status === "completed";
    case "closed": return b.status === "cancelled" || b.status === "expired";
    default: return true;
  }
}

export function matches(b: OvBooking & { customers: { full_name: string; phone: string | null; email?: string | null } | null }, q: string): boolean {
  const t = q.trim().toLowerCase();
  if (!t) return true;
  return [b.reference, b.customers?.full_name, b.customers?.email, b.customers?.phone, ...b.booking_stops.map((s) => s.address)]
    .some((v) => v?.toLowerCase().includes(t));
}
