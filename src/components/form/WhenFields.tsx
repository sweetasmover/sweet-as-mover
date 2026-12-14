"use client";
import { useEffect, useState } from "react";
import { START_TIMES, todayNZ } from "@/lib/dates";
import { Select, TextField, Toggle } from "./Fields";

export type When = { date: string; time: string; flexible: boolean };
export const emptyWhen: When = { date: "", time: START_TIMES[1], flexible: false };

export function validateWhen(w: When): string | undefined {
  if (!w.date) return "Please choose a date.";
  if (w.date < todayNZ()) return "Please choose today or a future date.";
}

export function WhenFields({ value, onChange, error, timeLabel = "Preferred start time" }: {
  value: When; onChange: (w: When) => void; error?: string; timeLabel?: string;
}) {
  const [min, setMin] = useState<string | undefined>();
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMin(todayNZ()), []);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextField label="Date" type="date" min={min} value={value.date} onChange={(v) => onChange({ ...value, date: v })} required error={error} />
      <Select label={timeLabel} value={value.time} onChange={(v) => onChange({ ...value, time: v })} options={START_TIMES} />
      <div className="sm:col-span-2">
        <Toggle label="My date is flexible" hint="Let us know in the notes which other days could work." checked={value.flexible}
          onChange={(v) => onChange({ ...value, flexible: v })} />
      </div>
    </div>
  );
}
