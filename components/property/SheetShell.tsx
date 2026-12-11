"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Printer } from "lucide-react";

/** Screen-only toolbar for the one-page sheet, plus an optional contact block the sharer can switch off. */
export function SheetShell({
  backHref,
  labels,
  contact,
  children,
}: {
  backHref: string;
  labels: { print: string; hideContact: string; back: string; hint: string };
  contact: React.ReactNode;
  children: React.ReactNode;
}) {
  const [hide, setHide] = useState(false);
  return (
    <div className="min-h-screen bg-mist py-6 print:bg-white print:py-0">
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center gap-3 px-4">
        <Link href={backHref} className="btn-ghost"><ArrowLeft className="h-4 w-4" /> {labels.back}</Link>
        <span className="flex-1" />
        {contact && (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} className="h-4 w-4 accent-[#141414]" /> {labels.hideContact}
          </label>
        )}
        <button type="button" onClick={() => window.print()} className="btn-primary"><Printer className="h-4 w-4" /> {labels.print}</button>
      </div>
      {contact && <p className="no-print mx-auto mb-4 max-w-[210mm] px-4 text-xs text-slate">{labels.hint}</p>}
      <div className="sheet mx-auto max-w-[210mm] bg-white p-8 shadow-xl sm:p-10">
        {children}
        {!hide && contact}
      </div>
    </div>
  );
}
