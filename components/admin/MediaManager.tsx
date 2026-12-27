"use client";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Loader2, Star, Trash2, Upload } from "lucide-react";
import { addImages, deleteImage, reorderImages, setCover } from "@/app/admin/actions";
import { compressImage, extFor, isPhotoFile, uploadToStorage } from "@/lib/admin/upload";
import type { PropertyImage } from "@/lib/types";

export function MediaManager({ propertyId, images }: { propertyId: string; images: PropertyImage[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [pending, start] = useTransition();
  const sorted = [...images].sort((a, b) => a.sort_order - b.sort_order);

  async function upload(files: FileList | File[]) {
    const list = Array.from(files).filter(isPhotoFile).slice(0, 30);
    if (!list.length) return;
    setErr(null);
    const done: { url: string; path: string }[] = [];
    try {
      for (let k = 0; k < list.length; k++) {
        setBusy(`Preparing and uploading ${k + 1} of ${list.length}…`);
        if (list[k].size > 25 * 1024 * 1024) throw new Error(`${list[k].name} is larger than 25 MB`);
        const blob = await compressImage(list[k]);
        done.push(await uploadToStorage(propertyId, blob, extFor(blob, list[k].name)));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    }
    if (done.length) {
      setBusy("Saving…");
      const res = await addImages(propertyId, done);
      if (res.error) setErr(res.error);
    }
    setBusy(null);
    router.refresh();
  }

  const act = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setErr(null);
      const res = await fn();
      if (res.error) setErr(res.error);
      router.refresh();
    });

  const move = (idx: number, d: number) => {
    const ids = sorted.map((x) => x.id);
    const j = idx + d;
    if (j < 0 || j >= ids.length) return;
    [ids[idx], ids[j]] = [ids[j], ids[idx]];
    act(() => reorderImages(propertyId, ids));
  };

  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold">Photos <span className="text-sm font-normal text-slate">({sorted.length})</span></h3>
        {(pending || busy) && <Loader2 className="h-4 w-4 animate-spin text-slate" />}
      </div>
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files); }}
        onClick={() => input.current?.click()}
        className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border-2 border-dashed p-5 text-center text-sm transition ${drag ? "border-accent bg-accent-soft" : "border-line hover:border-accent"}`}
      >
        <Upload className="h-5 w-5 text-accent" />
        <span className="font-medium">{busy ?? "Drop photos or click to upload"}</span>
        <span className="text-[11px] text-slate">JPG/PNG/WebP/HEIC · auto-resized · first photo becomes the cover</span>
        <input ref={input} type="file" accept="image/*,.heic,.heif" multiple hidden onChange={(e) => e.target.files && upload(e.target.files)} />
      </div>
      {err && <p className="mt-3 text-sm text-danger">{err}</p>}
      {sorted.length > 0 && (
        <ul className="mt-4 grid grid-cols-2 gap-2.5">
          {sorted.map((img, idx) => (
            <li key={img.id} className={`group relative aspect-[4/3] overflow-hidden rounded-lg bg-mist ${img.is_cover ? "ring-2 ring-accent" : ""}`}>
              <Image src={img.url} alt="" fill sizes="160px" className="object-cover" />
              {img.is_cover && <span className="absolute left-1.5 top-1.5 rounded bg-accent px-1.5 py-0.5 text-[10px] font-semibold text-white">COVER</span>}
              <div className="absolute inset-x-0 bottom-0 flex justify-between bg-gradient-to-t from-black/70 p-1.5 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                <div className="flex gap-1">
                  <button type="button" title="Move left" onClick={() => move(idx, -1)} className="rounded bg-white/90 p-1"><ArrowLeft className="h-3.5 w-3.5" /></button>
                  <button type="button" title="Move right" onClick={() => move(idx, 1)} className="rounded bg-white/90 p-1"><ArrowRight className="h-3.5 w-3.5" /></button>
                </div>
                <div className="flex gap-1">
                  {!img.is_cover && (
                    <button type="button" title="Make cover" onClick={() => act(() => setCover(propertyId, img.id))} className="rounded bg-white/90 p-1"><Star className="h-3.5 w-3.5" /></button>
                  )}
                  <button type="button" title="Delete" onClick={() => confirm("Delete this photo?") && act(() => deleteImage(img.id))} className="rounded bg-white/90 p-1 text-danger"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
