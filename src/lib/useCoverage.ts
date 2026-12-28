"use client";
import { useEffect, useState } from "react";
import type { Facts, MoveType } from "./quotes/coverage";
import { tripType } from "./tripDistance";

export type CoverageState = { status: "checking" | "instant" | "manual"; far: boolean };
/** Asks the server whether this move can have an instant price. If it can't answer, the town list decides, as it always has. */
export function useCoverage(type: MoveType, startsInstant: boolean, addresses: string[], facts: Facts, wait = 900): CoverageState {
  const given = addresses.map((a) => a.trim()).filter((a) => a.length >= 6);
  const body = JSON.stringify({ type, addresses: given, facts });
  const [answer, setAnswer] = useState<{ body: string; state: CoverageState } | null>(null);
  const skip = !startsInstant || given.length === 0;
  useEffect(() => {
    if (skip) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      let state: CoverageState;
      try {
        const r = await fetch("/api/coverage", { method: "POST", headers: { "Content-Type": "application/json" }, body, signal: ctrl.signal });
        if (!r.ok) throw new Error();
        const d = (await r.json()) as { instant: boolean; far: boolean };
        state = { status: d.instant ? "instant" : "manual", far: d.far };
      } catch {
        if (ctrl.signal.aborted) return;
        const { far } = tripType((JSON.parse(body) as { addresses: string[] }).addresses);
        state = { status: far ? "manual" : "instant", far };
      }
      setAnswer({ body, state });
    }, wait);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [body, skip, wait]);
  if (!startsInstant) return { status: "manual", far: false };
  if (skip) return { status: "instant", far: false };
  return answer?.body === body ? answer.state : { status: "checking", far: false };
}
