"use client";
import Image from "next/image";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";

type Img = { url: string; alt?: string | null };

export function Gallery({ images, title, photosLabel }: { images: Img[]; title: string; photosLabel: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const n = images.length;
  const go = useCallback((d: number) => setOpen((i) => (i == null ? i : (i + d + n) % n)), [n]);

  useEffect(() => {
    if (open == null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, go]);

  if (!n) return <div className="aspect-[16/9] rounded-2xl bg-mist" />;

  const side = images.slice(1, 5);
  return (
    <>
      <div className={`grid gap-2 overflow-hidden rounded-[1.75rem] ${side.length ? "md:grid-cols-4 md:grid-rows-2" : ""} md:h-[520px]`}>
        <button
          type="button"
          onClick={() => setOpen(0)}
          className={`relative aspect-[4/3] md:aspect-auto ${side.length ? "md:col-span-2 md:row-span-2" : "md:col-span-4 md:row-span-2"}`}
        >
          <Image src={images[0].url} alt={images[0].alt || title} fill priority sizes="(min-width: 768px) 50vw, 100vw" className="object-cover transition hover:brightness-95" />
        </button>
        {side.map((img, i) => (
          <button
            key={img.url + i}
            type="button"
            onClick={() => setOpen(i + 1)}
            className={`relative hidden md:block ${side.length === 1 ? "md:col-span-2 md:row-span-2" : side.length === 2 ? "md:col-span-2" : ""} ${side.length === 3 && i === 2 ? "md:col-span-2" : ""}`}
          >
            <Image src={img.url} alt={img.alt || title} fill sizes="25vw" className="object-cover transition hover:brightness-95" />
          </button>
        ))}
      </div>
      {n > 1 && (
        <button type="button" onClick={() => setOpen(0)} className="btn-outline mt-3 py-2 text-xs">
          <Images className="h-4 w-4" /> {photosLabel}
        </button>
      )}

      {open != null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95" role="dialog" aria-modal="true" onClick={() => setOpen(null)}>
          <button aria-label="Close" className="absolute right-4 top-4 rounded-full p-2 text-white hover:bg-white/10" onClick={() => setOpen(null)}>
            <X className="h-6 w-6" />
          </button>
          <span className="absolute left-5 top-5 text-sm text-white/70">{open + 1} / {n}</span>
          {n > 1 && (
            <button aria-label="Previous" className="absolute left-3 rounded-full p-3 text-white hover:bg-white/10" onClick={(e) => { e.stopPropagation(); go(-1); }}>
              <ChevronLeft className="h-7 w-7" />
            </button>
          )}
          <div className="relative h-[80vh] w-[90vw]" onClick={(e) => e.stopPropagation()}>
            <Image src={images[open].url} alt={images[open].alt || title} fill sizes="90vw" className="object-contain" />
          </div>
          {n > 1 && (
            <button aria-label="Next" className="absolute right-3 rounded-full p-3 text-white hover:bg-white/10" onClick={(e) => { e.stopPropagation(); go(1); }}>
              <ChevronRight className="h-7 w-7" />
            </button>
          )}
        </div>
      )}
    </>
  );
}
