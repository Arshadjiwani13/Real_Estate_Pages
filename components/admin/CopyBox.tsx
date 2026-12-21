"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Editable text with a Copy button. Edits stay on this screen only. */
export function CopyBox({ text, rows = 6, label = "Copy" }: { text: string; rows?: number; label?: string }) {
  const [value, setValue] = useState(text);
  const [done, setDone] = useState(false);
  const [prev, setPrev] = useState(text);
  if (text !== prev) { setPrev(text); setValue(text); }
  return (
    <div className="space-y-2">
      <textarea value={value} onChange={(e) => setValue(e.target.value)} rows={rows} className="input font-mono text-[13px] leading-relaxed" />
      <button
        type="button"
        className="btn-outline py-1.5 text-xs"
        onClick={async () => {
          try { await navigator.clipboard.writeText(value); } catch { /* clipboard blocked: the text can still be selected by hand */ }
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        }}
      >
        {done ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />} {done ? "Copied" : label}
      </button>
    </div>
  );
}
