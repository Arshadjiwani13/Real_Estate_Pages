"use client";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { addLandDocs, deleteLandDoc, setLandDocShare } from "@/app/admin/actions";
import { compressImage, extFor, isPhotoFile, uploadDoc } from "@/lib/admin/upload";
import type { LandDoc } from "@/lib/types";

const KINDS = [
  { value: "7/12", label: "7/12 extract" },
  { value: "8A", label: "8A extract" },
  { value: "map", label: "Map / naksha" },
  { value: "other", label: "Other" },
] as const;

/** 7/12 and other land records. Stored privately; shown only on the listing's private link, and only when ticked. */
export function LandRecords({ propertyId, docs, missing, unlisted }: { propertyId: string; docs: LandDoc[]; missing: boolean; unlisted: boolean }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<LandDoc["kind"]>("7/12");
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();

  async function upload(files: FileList) {
    setErr(null);
    const done: { path: string; mime: string; label: string }[] = [];
    try {
      const list = Array.from(files).slice(0, 10);
      for (let k = 0; k < list.length; k++) {
        const f = list[k];
        setBusy(`Uploading ${k + 1} of ${list.length}…`);
        if (f.size > 20 * 1024 * 1024) throw new Error(`${f.name} is larger than 20 MB`);
        const isPdf = f.type === "application/pdf" || /\.pdf$/i.test(f.name);
        if (!isPdf && !isPhotoFile(f)) throw new Error(`${f.name}: upload a PDF or a photo`);
        const blob = isPdf ? f : await compressImage(f, 2600, 0.9);
        const path = await uploadDoc(propertyId, blob, isPdf ? "pdf" : extFor(blob, f.name));
        done.push({ path, mime: isPdf ? "application/pdf" : blob.type, label: (label.trim() || f.name.replace(/\.[^.]+$/, "")).slice(0, 120) });
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    }
    if (done.length) {
      setBusy("Saving…");
      const r = await addLandDocs(propertyId, kind, done);
      if (r.error) setErr(r.error);
      else setLabel("");
    }
    setBusy(null);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  const act = (fn: () => Promise<{ error?: string }>) => start(async () => { setErr(null); const r = await fn(); if (r.error) setErr(r.error); router.refresh(); });

  return (
    <div className="card p-5">
      <h3 className="font-semibold">Land records (7/12, 8A, maps)</h3>
      <p className="mt-0.5 text-xs text-slate">
        Kept private. Shown only to people who open this property&apos;s <b>private link</b>, and only the ones marked “Shown”. Never on the public site.
        {!unlisted && " This property is not on a private link at the moment, so nobody can see them."}
      </p>
      {missing ? (
        <p className="mt-3 rounded-lg bg-danger/10 p-3 text-xs text-danger">One-time setup needed: run supabase/migrations/0005_land_records.sql in the Supabase SQL Editor.</p>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <select value={kind} onChange={(e) => setKind(e.target.value as LandDoc["kind"])} className="input py-2 text-sm">
              {KINDS.map((k) => <option key={k.value} value={k.value}>{k.label}</option>)}
            </select>
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label, e.g. Gat 63/2" className="input py-2 text-sm" />
          </div>
          <button type="button" disabled={!!busy} onClick={() => input.current?.click()} className="btn-outline mt-2 w-full py-2 text-sm">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />} {busy ?? "Upload PDF or photo"}
          </button>
          <input ref={input} type="file" accept="application/pdf,image/*,.heic,.heif" multiple hidden onChange={(e) => e.target.files?.length && upload(e.target.files)} />
          {docs.length > 0 && (
            <ul className={`mt-3 divide-y divide-line text-sm ${pending ? "opacity-60" : ""}`}>
              {docs.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2 py-2">
                  <a href={`/doc/${d.id}`} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center gap-2 hover:underline">
                    <FileText className="h-4 w-4 shrink-0 text-accent" />
                    <span className="truncate">{d.label || d.kind}</span>
                    <span className="chip shrink-0">{d.kind}</span>
                  </a>
                  <div className="flex shrink-0 gap-1">
                    <button type="button" onClick={() => act(() => setLandDocShare(d.id, !d.share))} className={`rounded-md px-2 py-1 text-xs ${d.share ? "bg-success/15 text-success" : "bg-mist text-slate"}`} title="Show on the private link">
                      {d.share ? <Eye className="inline h-3.5 w-3.5" /> : <EyeOff className="inline h-3.5 w-3.5" />} {d.share ? "Shown" : "Admin only"}
                    </button>
                    <button type="button" onClick={() => confirm("Delete this document?") && act(() => deleteLandDoc(d.id))} className="rounded-md p-1.5 text-danger hover:bg-danger/10" title="Delete"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {err && <p className="mt-2 text-xs text-danger">{err}</p>}
    </div>
  );
}
