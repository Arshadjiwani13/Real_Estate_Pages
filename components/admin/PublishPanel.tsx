"use client";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, Copy, ExternalLink, EyeOff, Globe, Link2, Trash2 } from "lucide-react";
import { deleteProperty, setFeatured, setVisibility, type Visibility } from "@/app/admin/actions";
import { SITE_URL } from "@/lib/env";
import { Toggle } from "./Toggle";

const OPTIONS: { value: Visibility; title: string; body: string; icon: typeof Globe }[] = [
  { value: "hidden", title: "Hidden", body: "Only you can see it, here in the admin panel.", icon: EyeOff },
  { value: "private", title: "Private link", body: "Not on the website, in search or on Google. Opens only for people you send the link to.", icon: Link2 },
  { value: "public", title: "Public", body: "Shown on the website for every visitor.", icon: Globe },
];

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
  const mode: Visibility = !published ? "hidden" : unlisted ? "private" : "public";
  const link = `${SITE_URL}/properties/${slug}`;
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
      <div>
        <p className="font-semibold">Who can see this property</p>
        <div className={`mt-3 space-y-2 ${pending ? "opacity-60" : ""}`}>
          {OPTIONS.map((o) => {
            const active = mode === o.value;
            const blocked = o.value !== "hidden" && !published && gaps.length > 0;
            return (
              <button
                key={o.value}
                type="button"
                disabled={pending || blocked}
                aria-pressed={active}
                onClick={() => !active && run(() => setVisibility(id, o.value))}
                className={`flex w-full items-start gap-3 rounded-xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${active ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink"}`}
              >
                <o.icon className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  <span className="block text-sm font-semibold">{o.title}</span>
                  <span className={`block text-xs ${active ? "text-white/70" : "text-slate"}`}>{o.body}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {!published && gaps.length > 0 && (
        <div className="rounded-lg bg-accent-soft p-3 text-xs">
          <p className="mb-1 flex items-center gap-1.5 font-semibold"><AlertCircle className="h-3.5 w-3.5" /> Before sharing or publishing, add:</p>
          <ul className="ml-5 list-disc space-y-0.5">{gaps.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
      )}
      {mode !== "hidden" && (
        <div className={`rounded-xl border p-3 ${mode === "private" ? "border-accent bg-accent-soft" : "border-line bg-mist/50"}`}>
          <p className="text-xs font-semibold">{mode === "private" ? "Private link to share" : "Link to this property"}</p>
          <p className="mt-1 select-all break-all rounded-md bg-white px-2 py-1.5 font-mono text-[11px] leading-snug">{link}</p>
          <button
            type="button"
            className="btn-primary mt-2 w-full py-2 text-xs"
            onClick={async () => {
              await navigator.clipboard.writeText(link);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            }}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />} {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      )}
      {mode === "public" && (
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold">Featured on home page</p>
            <p className="text-xs text-slate">Shown first, and used for the hero image</p>
          </div>
          <Toggle checked={featured} disabled={pending} onChange={(v) => run(() => setFeatured(id, v))} label="Featured" />
        </div>
      )}
      <div>
        <div className="mb-1 flex justify-between text-xs"><span className="font-medium">Listing completeness</span><span className="text-slate">{score}%</span></div>
        <div className="h-1.5 overflow-hidden rounded-full bg-mist"><div className="h-full rounded-full bg-accent" style={{ width: `${score}%` }} /></div>
        <p className="mt-1 text-[11px] text-slate">Optional details help buyers decide; nothing beyond the basics is required.</p>
      </div>
      {err && <p className="text-sm text-danger">{err}</p>}
      <div className="flex gap-2 border-t border-line pt-4">
        {published && (
          <Link href={`/properties/${slug}`} target="_blank" className="btn-outline flex-1 py-2 text-xs"><ExternalLink className="h-3.5 w-3.5" /> Open page</Link>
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
