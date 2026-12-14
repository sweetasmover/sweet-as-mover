import type { Metadata } from "next";
import { FileText, Lock, Trash2 } from "lucide-react";
import { requirePartner } from "@/lib/partners/auth";
import { userClient } from "@/lib/supabase/server";
import { PageTitle } from "@/components/partner/PartnerViews";
import { DocumentUpload } from "@/components/partner/DocumentUpload";
import { SubmitButton } from "@/components/partner/SubmitButton";
import { DOC_TYPES, docStatusLabels, docStatusTone } from "@/lib/partners/constants";
import { formatNZDate } from "@/lib/dates";
import { deleteMyDocument } from "../actions";

export const metadata: Metadata = { title: "Documents" };

export default async function PartnerDocuments() {
  const me = await requirePartner();
  const sb = await userClient();
  const { data: docs } = await sb.from("partner_documents").select("id, doc_type, file_name, expires_on, status, review_note, created_at").order("created_at", { ascending: false });
  const have = new Set((docs ?? []).filter((d) => d.status !== "rejected").map((d) => d.doc_type));
  const needed = ["driver_licence", "insurance", "vehicle_registration", "wof_cof"].filter((t) => !have.has(t));
  return (
    <>
      <PageTitle title="Documents" subtitle="We check these before you can accept jobs, and again when they expire." />
      <p className="mb-5 flex items-start gap-2 rounded-xl bg-blue-50 p-3 text-sm text-blue-900"><Lock aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />Your documents are stored privately. Only you and the Sweet as Mover office can see them.</p>
      {needed.length > 0 && <p className="mb-5 rounded-xl bg-amber-50 p-3 text-amber-900"><span className="font-semibold">Still needed:</span> {needed.map((t) => DOC_TYPES[t]).join(", ")}.</p>}
      <div className="grid gap-5 md:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="mb-3 font-bold">Upload a document</h2><DocumentUpload partnerId={me.partnerId} /></section>
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-2 font-bold">Your documents</h2>
          {docs?.length ? (
            <ul className="divide-y divide-slate-100">
              {docs.map((d) => (
                <li key={d.id} className="flex items-start gap-3 py-3">
                  <FileText aria-hidden className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{DOC_TYPES[d.doc_type] ?? d.doc_type}</p>
                    <p className="truncate text-sm text-slate-500">{d.file_name}{d.expires_on ? ` · expires ${formatNZDate(d.expires_on)}` : ""}</p>
                    <span className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-xs font-semibold ${docStatusTone[d.status]}`}>{docStatusLabels[d.status]}</span>
                    {d.review_note && <p className="mt-1 text-sm text-slate-700"><span className="font-semibold">Note:</span> {d.review_note}</p>}
                  </div>
                  {d.status !== "accepted" && (
                    <form action={deleteMyDocument}><input type="hidden" name="id" value={d.id} />
                      <SubmitButton pending="…" confirm="Remove this document?" className="rounded-full p-2 text-slate-400 hover:bg-red-50 hover:text-red-700"><Trash2 aria-label="Remove" className="h-4 w-4" /></SubmitButton>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          ) : <p className="text-slate-500">Nothing uploaded yet.</p>}
        </section>
      </div>
    </>
  );
}
