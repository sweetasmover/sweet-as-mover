"use client";
import { useFormStatus } from "react-dom";

/** A submit button that disables itself while the form is sending, so a job can't be tapped twice. */
export function SubmitButton({ children, pending, className, confirm }: { children: React.ReactNode; pending: string; className: string; confirm?: string }) {
  const { pending: busy } = useFormStatus();
  return (
    <button type="submit" disabled={busy} className={className}
      onClick={confirm ? (e) => { if (!window.confirm(confirm)) e.preventDefault(); } : undefined}>
      {busy ? pending : children}
    </button>
  );
}
