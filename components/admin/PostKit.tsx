"use client";
import { useState } from "react";
import { ExternalLink, Link2 } from "lucide-react";
import { CopyBox } from "./CopyBox";
import { CHANNELS } from "@/lib/channels";
import type { Post } from "@/lib/posts";

export type PostKitProperty = { id: string; title: string; slug: string; hidden: boolean; posts: Post[]; links: { key: string; label: string; url: string }[] };

export function PostKit({ items }: { items: PostKitProperty[] }) {
  const [id, setId] = useState(items[0]?.id ?? "");
  const cur = items.find((x) => x.id === id) ?? items[0];
  if (!cur) return <p className="card p-8 text-center text-sm text-slate">No properties yet.</p>;
  const label = (k: string) => CHANNELS.find((c) => c.key === k)?.label ?? k;

  return (
    <div className="space-y-6">
      <label className="block max-w-xl">
        <span className="label">Property</span>
        <select value={cur.id} onChange={(e) => setId(e.target.value)} className="input">
          {items.map((p) => <option key={p.id} value={p.id}>{p.title}{p.hidden ? " (hidden: links will not open)" : ""}</option>)}
        </select>
      </label>
      {cur.hidden && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">This property is hidden, so its links will not open. Set it to Private link or Public first.</p>}

      <div className="grid gap-5 lg:grid-cols-2">
        {cur.posts.map((post) => {
          const fb = post.channel === "facebook" && post.link ? `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(post.link)}` : null;
          const wa = post.channel === "whatsapp" || post.channel === "broker-group" ? `https://wa.me/?text=${encodeURIComponent(post.text)}` : null;
          const li = post.channel === "linkedin" && post.link ? `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(post.link)}` : null;
          const open = fb ?? wa ?? li;
          return (
            <section key={post.channel} className="card space-y-3 p-5">
              <div>
                <h2 className="font-semibold">{post.title}</h2>
                <p className="mt-0.5 text-xs text-slate">{post.hint}</p>
              </div>
              <CopyBox text={post.text} rows={Math.min(12, post.text.split("\n").length + 2)} label="Copy text" />
              {open && (
                <a href={open} target="_blank" rel="noopener noreferrer" className="btn-ghost inline-flex py-1.5 text-xs">
                  <ExternalLink className="h-3.5 w-3.5" /> Open {label(post.channel)} with this
                </a>
              )}
            </section>
          );
        })}
      </div>

      <section className="card p-5">
        <h2 className="flex items-center gap-2 font-semibold"><Link2 className="h-4 w-4" /> Tracked links</h2>
        <p className="mt-0.5 text-xs text-slate">Each link opens the same listing; enquiries sent after opening it are tagged with the channel in Enquiries.</p>
        <ul className="mt-4 divide-y divide-line text-sm">
          {cur.links.map((l) => (
            <li key={l.key} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span className="w-32 shrink-0 font-medium">{l.label}</span>
              <code className="min-w-0 flex-1 truncate text-xs text-slate">{l.url}</code>
              <button type="button" className="btn-outline py-1 text-xs" onClick={() => navigator.clipboard.writeText(l.url).catch(() => {})}>Copy</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
