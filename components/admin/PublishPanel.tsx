"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Copy, ExternalLink, Trash2 } from "lucide-react";
import { deleteProperty, setFeatured, setPublished, setUnlisted } from "@/app/admin/actions";
import { Toggle } from "./Toggle";

export function PublishPanel({
  id,
  slug,
  published,
  featured,
  unlisted,
  gaps,
  score,
}: {
  id: string;
  slug: string;
  published: boolean;
  featured: boolean;
  unlisted: boolean;
  gaps: string[];
  score: number;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const run = (fn: () => Promise<{ error?: string }>, after?: () => void) =>
    start(async () => {
      setErr(null);
      const res = await fn();
      if (res.error) setErr(res.error);
      else {
        after?.();
        router.refresh();
      }
    });

  return (
    <div className="card space-y-5 p-5">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold">Visible on website</p>
          <p className="text-xs text-slate">{published ? "Live — visitors can see it" : "Hidden — only you can see it"}</p>
        </div>
        <Toggle checked={published} disabled={pending || (!published && gaps.length > 0)} onChange={(v) => run(() => setPublished(id, v))} label="Visible on website" />
      </div>
      {!published && gaps.length > 0 && (
        <div className="rounded-lg bg-accent-soft p-3 text-xs">
          <p className="mb-1 flex items-center gap-1.5 font-semibold"><AlertCircle className="h-3.5 w-3.5" /> To publish, add:</p>
          <ul className="ml-5 list-disc space-y-0.5">{gaps.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
      )}
      <div className="flex items-center justify-between">
        <div>
          <p className="font-semibold">Featured on home page</p>
          <p className="text-xs text-slate">Shown first, and used for the hero image</p>
        </div>
        <Toggle checked={featured} disabled={pending} onChange={(v) => run(() => setFeatured(id, v))} label="Featured" />
      </div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-semibold">Link-only</p>
          <p className="text-xs text-slate">
            {unlisted
              ? "Not in any list, search or Google. Only people you send the link to can open it."
              : "Off — the listing appears in the public list. Switching on gives it a new private link."}
          </p>
        </div>
        <Toggle checked={unlisted} disabled={pending} onChange={(v) => run(() => setUnlisted(id, v))} label="Link-only" />
      </div>
      {published && (
        <button
          type="button"
          className="btn-outline w-full py-2 text-xs"
          onClick={async () => {
            await navigator.clipboard.writeText(`${window.location.origin}/properties/${slug}`);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? <Check className="h-3.5 w-3.5 text-success" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Link copied" : unlisted ? "Copy private link" : "Copy link"}
        </button>
      )}
      <div>
        <div className="mb-1 flex justify-between text-xs"><span className="font-medium">Listing completeness</span><span className="text-slate">{score}%</span></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-mist"><div className="h-full rounded-full bg-accent" style={{ width: `${score}%` }} /></div>
        <p className="mt-1 text-[11px] text-slate">Optional details help buyers decide; nothing beyond the basics is required.</p>
      </div>
      {err && <p className="text-sm text-danger">{err}</p>}
      <div className="flex gap-2 border-t border-line pt-4">
        {published && (
          <Link href={`/properties/${slug}`} target="_blank" className="btn-outline flex-1 py-2 text-xs"><ExternalLink className="h-3.5 w-3.5" /> View live</Link>
        )}
        <button
          type="button"
          onClick={() => confirm("Delete this property permanently, including photos? This cannot be undone.") && run(() => deleteProperty(id), () => router.push("/admin/properties"))}
          className="btn flex-1 py-2 text-xs text-danger hover:bg-danger/10"
        >
          <Trash2 className="h-3.5 w-3.5" /> Delete
        </button>
      </div>
    </div>
  );
}
