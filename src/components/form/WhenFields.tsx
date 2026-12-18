"use client";
import { useEffect, useState } from "react";
import { START_TIMES, formatNZDate, todayNZ } from "@/lib/dates";
import { Select, TextField } from "./Fields";

export type DateMode = "flexible" | "asap" | "specific" | "between";
/** date: the day (specific), roughly-when day (flexible) or first day (between); empty for ASAP. dateTo: last day (between). */
export type When = { mode: DateMode; date: string; dateTo: string; time: string; flexible: boolean };
export const emptyWhen: When = { mode: "specific", date: "", dateTo: "", time: START_TIMES[0], flexible: false };

const MODES: { value: DateMode; label: string; hint: string }[] = [
  { value: "flexible", label: "Flexible", hint: "Pick roughly when. We'll suggest the best day near it." },
  { value: "asap", label: "ASAP", hint: "We'll offer you our first available day." },
  { value: "specific", label: "Specific date", hint: "" },
  { value: "between", label: "Between dates", hint: "Any day in this range works for you." },
];
const MAX_RANGE_DAYS = 90;

const modeOf = (w: When): DateMode => w.mode ?? "specific"; // older saved forms have no mode

export function validateWhen(w: When): { date?: string; dateTo?: string } | undefined {
  const mode = modeOf(w);
  if (mode === "asap") return;
  const today = todayNZ();
  if (!w.date) return { date: mode === "between" ? "Please choose the first possible day." : "Please choose a date." };
  if (w.date < today) return { date: "Please choose today or a future date." };
  if (mode === "between") {
    if (!w.dateTo) return { dateTo: "Please choose the last possible day." };
    if (w.dateTo < w.date) return { dateTo: "The last day must be on or after the first day." };
    const days = (Date.parse(w.dateTo) - Date.parse(w.date)) / 86400000;
    if (days > MAX_RANGE_DAYS) return { dateTo: `Please keep the range within ${MAX_RANGE_DAYS} days.` };
  }
}

/** Short wording for summaries, e.g. "Between Monday 15 February 2027 and Friday 19 February 2027". */
export function describeWhen(w: When): string {
  const mode = modeOf(w);
  if (mode === "asap") return "As soon as possible";
  if (!w.date) return "";
  if (mode === "flexible") return `Flexible, around ${formatNZDate(w.date)}`;
  if (mode === "between") return w.dateTo ? `Between ${formatNZDate(w.date)} and ${formatNZDate(w.dateTo)}` : `From ${formatNZDate(w.date)}`;
  return formatNZDate(w.date);
}

export function WhenFields({ value, onChange, error, timeLabel = "Preferred start time" }: {
  value: When; onChange: (w: When) => void; error?: { date?: string; dateTo?: string }; timeLabel?: string;
}) {
  const [min, setMin] = useState<string | undefined>();
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setMin(todayNZ()), []);
  const mode = modeOf(value);
  const pick = (m: DateMode) => onChange({ ...value, mode: m, flexible: m !== "specific", date: m === "asap" ? "" : value.date, dateTo: m === "between" ? value.dateTo : "" });
  const hint = MODES.find((m) => m.value === mode)?.hint;

  return (
    <div className="space-y-4">
      <fieldset>
        <legend className="font-semibold">Moving date</legend>
        <div className="mt-2 flex flex-wrap gap-2" role="radiogroup">
          {MODES.map((m) => (
            <button key={m.value} type="button" role="radio" aria-checked={mode === m.value} onClick={() => pick(m.value)}
              className={`min-h-11 rounded-xl border-2 px-4 py-2 font-semibold transition-colors ${mode === m.value ? "border-brand-blue bg-brand-blue text-white" : "border-neutral-300 bg-white text-neutral-800 hover:border-brand-blue"}`}>
              {m.label}
            </button>
          ))}
        </div>
        {hint && <p className="mt-2 text-sm text-neutral-600">{hint}</p>}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        {mode === "specific" && (
          <TextField label="Date" type="date" min={min} value={value.date} onChange={(v) => onChange({ ...value, date: v })} required error={error?.date} />
        )}
        {mode === "flexible" && (
          <TextField label="Roughly when?" type="date" min={min} value={value.date} onChange={(v) => onChange({ ...value, date: v })} required error={error?.date} />
        )}
        {mode === "between" && (
          <>
            <TextField label="First possible day" type="date" min={min} value={value.date}
              onChange={(v) => onChange({ ...value, date: v, dateTo: value.dateTo && value.dateTo < v ? "" : value.dateTo })} required error={error?.date} />
            <TextField label="Last possible day" type="date" min={value.date || min} value={value.dateTo} onChange={(v) => onChange({ ...value, dateTo: v })} required error={error?.dateTo} />
          </>
        )}
        <Select label={timeLabel} value={value.time} onChange={(v) => onChange({ ...value, time: v })} options={START_TIMES} />
      </div>
    </div>
  );
}
