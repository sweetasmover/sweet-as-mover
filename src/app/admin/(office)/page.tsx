import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireOffice } from "@/lib/admin/auth";
import { userClient } from "@/lib/supabase/server";
import { formatNZD } from "@/lib/settings";
import { formatNZDate } from "@/lib/dates";
import { ALL_STATUSES, serviceLabels, statusColors, statusLabels } from "@/lib/admin/labels";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

type Row = {
  id: string; reference: string; service: string; status: string; is_test: boolean; move_date: string | null; created_at: string;
  customers: { full_name: string; email: string; phone: string } | null;
  quote_versions: { version: number; total_cents: number | null; kind: string }[];
};

async function BookingTable({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireOffice();
  const { q = "", status = "" } = await searchParams;
  const sb = await userClient();
  let query = sb.from("bookings")
    .select("id, reference, service, status, is_test, move_date, created_at, customers(full_name, email, phone), quote_versions(version, total_cents, kind)")
    .order("created_at", { ascending: false }).limit(200);
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) return <p className="text-red-700">Couldn&apos;t load bookings.</p>;
  const term = q.trim().toLowerCase();
  const rows = (data as unknown as Row[]).filter((r) => !term || [r.reference, r.customers?.full_name, r.customers?.email, r.customers?.phone].some((v) => v?.toLowerCase().includes(term)));
  const counts = (s: string) => (data as unknown as Row[]).filter((r) => r.status === s).length;

  return (
    <>
      <form className="mb-4 flex flex-wrap gap-3" role="search">
        <input name="q" defaultValue={q} placeholder="Search name, phone or ref" aria-label="Search bookings"
          className="w-full flex-1 rounded-xl border-2 border-neutral-300 px-4 py-3 sm:min-w-64 sm:py-2" />
        <select name="status" defaultValue={status} aria-label="Status" className="rounded-xl border-2 border-neutral-300 px-3 py-2">
          <option value="">All statuses</option>
          {ALL_STATUSES.map((s) => <option key={s} value={s}>{statusLabels[s]}</option>)}
        </select>
        <button className="rounded-full bg-brand-blue px-5 py-2 font-bold text-white">Search</button>
      </form>
      {!status && (
        <p className="mb-3 text-sm text-neutral-700">
          {counts("request")} new · {counts("needs_review")} need review · {counts("held")} awaiting deposit · {counts("confirmed")} confirmed
        </p>
      )}
      <ul className="space-y-3 md:hidden">
        {rows.map((r) => {
          const latest = [...r.quote_versions].sort((a, b) => b.version - a.version)[0];
          return (
            <li key={r.id}>
              <Link href={`/admin/bookings/${r.reference}`} className="block rounded-xl border bg-white p-4 shadow-sm active:bg-blue-50">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold">{r.customers?.full_name}</p>
                    <p className="text-sm text-neutral-600">{serviceLabels[r.service]} · {r.move_date ? formatNZDate(r.move_date) : "no date"}</p>
                  </div>
                  <span className={`shrink-0 rounded-full px-2 py-1 text-xs font-semibold ${statusColors[r.status]}`}>{statusLabels[r.status]}</span>
                </div>
                <p className="mt-2 flex justify-between text-sm">
                  <span className="font-mono">{r.reference}{r.is_test ? " · TEST" : ""}</span>
                  <span className="font-semibold">{latest?.total_cents != null ? formatNZD(latest.total_cents) : "Quote needed"}</span>
                </p>
              </Link>
            </li>
          );
        })}
        {rows.length === 0 && <li className="rounded-xl border bg-white p-6 text-center text-neutral-600">No bookings yet.</li>}
      </ul>
      <div className="hidden overflow-x-auto rounded-xl border bg-white md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-neutral-100">
            <tr><th className="p-3">Reference</th><th className="p-3">Customer</th><th className="p-3">Service</th><th className="p-3">Move date</th><th className="p-3">Price</th><th className="p-3">Status</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const latest = [...r.quote_versions].sort((a, b) => b.version - a.version)[0];
              return (
                <tr key={r.id} className="border-t hover:bg-blue-50">
                  <td className="p-3 font-mono"><Link className="text-brand-blue underline" href={`/admin/bookings/${r.reference}`}>{r.reference}</Link>{r.is_test && <span className="ml-2 rounded bg-yellow-200 px-1 text-xs">TEST</span>}</td>
                  <td className="p-3">{r.customers?.full_name}<br /><span className="text-neutral-600">{r.customers?.phone}</span></td>
                  <td className="p-3">{serviceLabels[r.service]}</td>
                  <td className="p-3">{r.move_date ? formatNZDate(r.move_date) : "–"}</td>
                  <td className="p-3">{latest?.total_cents != null ? formatNZD(latest.total_cents) : "Quote needed"}{latest?.kind === "fixed_provisional" && <span className="block text-xs text-amber-800">provisional</span>}</td>
                  <td className="p-3"><span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusColors[r.status]}`}>{statusLabels[r.status]}</span></td>
                </tr>
              );
            })}
            {rows.length === 0 && <tr><td colSpan={6} className="p-6 text-center text-neutral-600">No bookings yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default function AdminHome({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <h1 className="mb-4 text-3xl font-black">Enquiries and bookings</h1>
      <Suspense fallback={<p>Loading…</p>}>
        <BookingTable searchParams={searchParams as Promise<{ q?: string; status?: string }>} />
      </Suspense>
    </>
  );
}
