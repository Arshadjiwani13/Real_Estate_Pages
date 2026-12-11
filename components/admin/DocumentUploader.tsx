"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, Loader2, Trash2, Upload } from "lucide-react";
import { setDocument } from "@/app/admin/actions";
import { compressImage, extFor, uploadToStorage } from "@/lib/admin/upload";

function Row({ propertyId, field, label, url, accept }: { propertyId: string; field: "floor_plan_url" | "brochure_url"; label: string; url?: string | null; accept: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onFile(f: File) {
    setBusy(true);
    setErr(null);
    try {
      if (f.size > 20 * 1024 * 1024) throw new Error("File is larger than 20 MB");
      const blob = f.type.startsWith("image/") ? await compressImage(f, 2400, 0.9) : f;
      const up = await uploadToStorage(propertyId, blob, extFor(blob, f.name));
      const res = await setDocument(propertyId, field, up);
      if (res.error) throw new Error(res.error);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    }
    setBusy(false);
  }

  return (
    <div className="flex items-center justify-between gap-3 py-2.5 text-sm">
      <div className="flex min-w-0 items-center gap-2">
        <FileText className="h-4 w-4 shrink-0 text-accent" />
        {url ? <a href={url} target="_blank" rel="noopener noreferrer" className="truncate underline">{label}</a> : <span className="text-slate">{label}</span>}
        {err && <span className="text-xs text-danger">{err}</span>}
      </div>
      <div className="flex gap-1">
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="rounded-md p-1.5 hover:bg-mist" title="Upload">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        </button>
        {url && (
          <button type="button" disabled={busy} onClick={async () => { if (confirm(`Remove ${label}?`)) { await setDocument(propertyId, field, null); router.refresh(); } }} className="rounded-md p-1.5 text-danger hover:bg-danger/10" title="Remove">
            <Trash2 className="h-4 w-4" />
          </button>
        )}
        <input ref={input} type="file" accept={accept} hidden onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
      </div>
    </div>
  );
}

export function DocumentUploader({ propertyId, floorPlan, brochure }: { propertyId: string; floorPlan?: string | null; brochure?: string | null }) {
  return (
    <div className="card p-5">
      <h3 className="mb-1 font-semibold">Documents</h3>
      <div className="divide-y divide-line">
        <Row propertyId={propertyId} field="floor_plan_url" label="Floor plan" url={floorPlan} accept="image/*,application/pdf" />
        <Row propertyId={propertyId} field="brochure_url" label="Brochure (PDF)" url={brochure} accept="application/pdf" />
      </div>
    </div>
  );
}
