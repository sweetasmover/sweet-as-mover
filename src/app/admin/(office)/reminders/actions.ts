"use server";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireOffice } from "@/lib/admin/auth";
import { XeroError } from "@/lib/xero/client";
import { approveReminder, skipReminder } from "@/lib/xero/reminders";

export type ReminderState = { error?: string };
export async function decideReminder(_: ReminderState, f: FormData): Promise<ReminderState> {
  const me = await requireOffice();
  const p = z.object({ id: z.string().uuid(), do: z.enum(["send", "skip"]), shown: z.coerce.number().int().positive(), note: z.string().trim().max(600) })
    .safeParse({ id: f.get("id"), do: f.get("do"), shown: f.get("shown"), note: f.get("note") ?? "" });
  if (!p.success) return { error: "Check the message, then try again." };
  try {
    if (p.data.do === "send") await approveReminder(p.data.id, p.data.shown, p.data.note, me);
    else await skipReminder(p.data.id, me);
  } catch (e) {
    if (e instanceof XeroError) return { error: e.message };
    console.error("Reminder failed", (e as Error).message);
    return { error: "Something went wrong. Check the booking's activity before trying again." };
  }
  redirect(`/admin/reminders?x=${p.data.do === "send" ? "sent" : "skipped"}`);
}
