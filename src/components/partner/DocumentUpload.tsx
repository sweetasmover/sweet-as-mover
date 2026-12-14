"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Upload } from "lucide-react";
import { browserClient } from "@/lib/supabase/browser";
import { DOC_ACCEPT, DOC_MAX_BYTES, DOC_TYPES } from "@/lib/partners/constants";

const extOf = (name: string) => (name.match(/\.([a-z0-9]{2,5})$/i)?.[1] ?? "bin").toLowerCase();

/** Uploads straight from the phone/computer to private storage, inside this partner's own folder. */
export function DocumentUpload({ partnerId }: { partnerId: string }) {
  const router = useRouter();
  const [type, setType] = useState("driver_licence");
  const [expires, setExpires] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string }>();

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    setMsg(undefined);
    if (!file) return setMsg({ ok: false, text: "Choose a photo or PDF first." });
    if (file.size > DOC_MAX_BYTES) return setMsg({ ok: false, text: "That file is over 10 MB. Try a smaller photo or a PDF." });
    if (!DOC_ACCEPT.split(",").includes(file.type)) return setMsg({ ok: false, text: "Please upload a PDF or a photo (JPG, PNG or HEIC)." });
    setBusy(true);
    try {
      const sb = browserClient();
      const path = `${partnerId}/${crypto.randomUUID()}.${extOf(file.name)}`;
      const up = await sb.storage.from("partner-docs").upload(path, file, { contentType: file.type, upsert: false });
      if (up.error) return setMsg({ ok: false, text: "Upload failed. Please try again." });
      const { error } = await sb.from("partner_documents").insert({
        partner_id: partnerId, doc_type: type, file_path: path, file_name: file.name.slice(0, 120), expires_on: expires || null,
      });
      if (error) {
        await sb.storage.from("partner-docs").remove([path]);
        return setMsg({ ok: false, text: "Couldn't save the document. Please try again." });
      }
      setFile(null); setExpires("");
      (e.target as HTMLFormElement).reset();
      setMsg({ ok: true, text: "Uploaded. We'll review it soon." });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  const input = "mt-1 block w-full rounded-xl border-2 border-slate-300 bg-white px-3 py-2.5";
  return (
    <form onSubmit={upload} className="space-y-4">
      <label className="block font-semibold">Document
        <select value={type} onChange={(e) => setType(e.target.value)} className={input}>
          {Object.entries(DOC_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      </label>
      <label className="block font-semibold">Photo or PDF
        <input type="file" accept={DOC_ACCEPT} onChange={(e) => setFile(e.target.files?.[0] ?? null)} className={`${input} file:mr-3 file:rounded-full file:border-0 file:bg-brand-blue/10 file:px-3 file:py-1 file:font-semibold file:text-brand-blue`} />
        <span className="mt-1 block text-sm font-normal text-slate-500">Up to 10 MB. On a phone you can take a photo directly.</span>
      </label>
      <label className="block font-semibold">Expiry date <span className="font-normal text-slate-500">(optional)</span>
        <input type="date" value={expires} onChange={(e) => setExpires(e.target.value)} className={input} />
      </label>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`rounded-lg px-3 py-2 font-semibold ${msg.ok ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-800"}`}>{msg.text}</p>}
      <button disabled={busy} className="inline-flex items-center gap-2 rounded-full bg-brand-blue px-6 py-3 font-bold text-white disabled:opacity-60">
        <Upload aria-hidden className="h-4 w-4" />{busy ? "Uploading…" : "Upload document"}
      </button>
    </form>
  );
}
