// When a balance reminder is due. Pure (no network), so it can be tested on its own.
import { addDays } from "./invoice";

/** Days after the due date. Each reminder still waits for the office to approve it. */
export const REMINDER_DAYS = [1, 7, 14] as const;
const MIN_GAP_DAYS = 5;

/** The reminder to prepare today, or null. Missed ones are never caught up one by one: only the latest is offered. */
export function reminderDue(dueDate: string, today: string, earlier: { days_overdue: number; decidedOn: string | null }[]): number | null {
  const stage = [...REMINDER_DAYS].reverse().find((d) => addDays(dueDate, d) <= today);
  if (!stage || earlier.some((r) => r.days_overdue >= stage || !r.decidedOn || addDays(r.decidedOn, MIN_GAP_DAYS) > today)) return null;
  return stage;
}

export function reminderNote(stage: number): string {
  if (stage >= 14) return "Please pay it today, or reply to this email if there's a problem so we can sort it out.";
  if (stage >= 7) return "Please pay it as soon as you can, or reply to this email if you have any questions.";
  return "If you've already paid, thank you, and please ignore this email.";
}
