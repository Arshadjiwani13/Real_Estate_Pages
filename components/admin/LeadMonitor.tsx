"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink, Loader2, MessageCircle, Radar, Save } from "lucide-react";
import { keepLead, saveLeadQueries, searchLeadsNow, setLeadStatus, type LeadStatus } from "@/app/admin/actions";
import type { LeadFind } from "@/lib/types";
import { CopyBox } from "./CopyBox";

type ReplySet = { id: string; title: string; reply: string; message: string };

const TONE: Record<LeadStatus, string> = { new: "bg-accent text-white", reviewed: "bg-mist text-ink", replied: "bg-success/15 text-success", ignored: "bg-mist text-slate" };

export function LeadMonitor({ leads, queries, suggested, replies, configured, missing }: { leads: LeadFind[]; queries: string[]; suggested: string[]; replies: ReplySet[]; configured: boolean; missing: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [filter, setFilter] = useState<LeadStatus | "all">("new");
  const [msg, setMsg] = useState<{ ok?: string; error?: string; notes?: string[] } | null>(null);
  const [terms, setTerms] = useState((queries.length ? queries : suggested).join("\n"));
  const [openId, setOpenId] = useState<string | null>(null);
  const [propId, setPropId] = useState(replies[0]?.id ?? "");
  const [phone, setPhone] = useState("");
  const [live, setLive] = useState<{ url: string; title: string; snippet: string; host: string; query: string; age: string | null }[] | null>(null);
  const [kept, setKept] = useState<Set<string>>(new Set());
  const list = useMemo(() => leads.filter((l) => filter === "all" || l.status === filter), [leads, filter]);
  const rep = replies.find((r) => r.id === propId) ?? replies[0];

  const run = (fn: () => Promise<{ error?: string; message?: string; errors?: string[] }>) =>
    start(async () => {
      setMsg(null);
      const r = await fn();
      setMsg(r.error ? { error: r.error } : { ok: r.message, notes: r.errors?.length ? r.errors : undefined });
      router.refresh();
    });

  const digits = phone.replace(/\D/g, "");
  const waNumber = digits.length === 10 ? `91${digits}` : digits;

  return (
    <div className="space-y-6">
      {missing && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">One-time setup needed: run supabase/migrations/0004_leads.sql in the Supabase SQL Editor.</p>}
      {!configured && (
        <p className="rounded-xl bg-accent-soft p-3 text-sm">
          The web search key is not set yet. Add <b>BRAVE_SEARCH_API_KEY</b> in Vercel → Project → Settings → Environment Variables, then redeploy. Until then, searches will not run.
        </p>
      )}

      <section className="card space-y-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold">Search terms</h2>
            <p className="mt-0.5 max-w-2xl text-xs text-slate">
              One per line, up to 10. Press Search now to look at posts from the last month that read like someone asking for a property (requirement, wanted,
              looking for…). Results are shown, not saved; press Keep on the ones you want to follow up. {queries.length ? "" : "These are suggestions built from your listings; save them or edit them."}
            </p>
          </div>
          <button type="button" disabled={pending} onClick={() => start(async () => { setMsg(null); const r = await searchLeadsNow(); if (r.error) return setMsg({ error: r.error }); setLive(r.finds ?? []); setMsg({ ok: r.message, notes: r.errors?.length ? r.errors : undefined }); })} className="btn-primary">
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Radar className="h-4 w-4" />} Search now
          </button>
        </div>
        <textarea value={terms} onChange={(e) => setTerms(e.target.value)} rows={5} className="input font-mono text-[13px]" />
        <button type="button" disabled={pending} onClick={() => run(() => saveLeadQueries(terms))} className="btn-outline py-2 text-xs"><Save className="h-3.5 w-3.5" /> Save terms</button>
        {msg?.ok && <p className="text-sm text-success">{msg.ok}</p>}
        {msg?.error && <p className="text-sm text-danger">{msg.error}</p>}
        {msg?.notes && <ul className="list-disc pl-5 text-xs text-slate">{msg.notes.map((n) => <li key={n}>{n}</li>)}</ul>}
      </section>

      {live && (
        <section className="card overflow-hidden">
          <div className="border-b border-line p-4">
            <h2 className="font-semibold">Results of this search ({live.length})</h2>
            <p className="text-xs text-slate">Not saved. They disappear when you leave this page.</p>
          </div>
          {live.length === 0 ? (
            <p className="p-8 text-center text-sm text-slate">No posts asking for a property were found this time.</p>
          ) : (
            <ul className="divide-y divide-line">
              {live.map((f) => (
                <li key={f.url} className="space-y-1 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="min-w-0 flex-1 font-medium hover:underline">{f.title || f.url} <ExternalLink className="inline h-3.5 w-3.5 text-slate" /></a>
                    <button
                      type="button"
                      disabled={pending || kept.has(f.url)}
                      onClick={() => start(async () => { const r = await keepLead(f); if (r.error) setMsg({ error: r.error }); else { setKept((s) => new Set(s).add(f.url)); router.refresh(); } })}
                      className="btn-outline py-1 text-xs"
                    >
                      {kept.has(f.url) ? "Kept" : "Keep"}
                    </button>
                  </div>
                  <p className="text-xs text-slate">{f.host}{f.age ? ` · posted ${f.age}` : ""} · search: {f.query}</p>
                  {f.snippet && <p className="text-sm text-ink/80">{f.snippet}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {rep && (
        <section className="card space-y-4 p-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-semibold">Reply and private message</h2>
              <p className="mt-0.5 max-w-2xl text-xs text-slate">Reply only to people who asked publicly for a property like yours, from your own account, and once. Each text carries its own tracked link.</p>
            </div>
            {replies.length > 1 && (
              <select value={rep.id} onChange={(e) => setPropId(e.target.value)} className="input max-w-xs py-2 text-sm">
                {replies.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
              </select>
            )}
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <p className="label">Public comment reply</p>
              <CopyBox text={rep.reply} rows={4} />
            </div>
            <div>
              <p className="label">Private message</p>
              <CopyBox text={rep.message} rows={6} />
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" placeholder="Number shown in their post" className="input max-w-[220px] py-2 text-sm" aria-label="Phone number from the post" />
                <a
                  href={digits.length >= 10 ? `https://wa.me/${waNumber}?text=${encodeURIComponent(rep.message)}` : undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-disabled={digits.length < 10}
                  className={`btn-whatsapp py-2 text-xs ${digits.length < 10 ? "pointer-events-none opacity-40" : ""}`}
                >
                  <MessageCircle className="h-3.5 w-3.5" /> Open in WhatsApp
                </a>
              </div>
              <p className="mt-1.5 text-[11px] text-slate">Only if the person published their number for this purpose. The number is not saved.</p>
            </div>
          </div>
        </section>
      )}

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
          <h2 className="font-semibold">Kept posts</h2>
          <div className="flex rounded-full bg-mist p-1 text-xs font-medium">
            {(["new", "reviewed", "replied", "ignored", "all"] as const).map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3 py-1.5 capitalize ${filter === f ? "bg-white shadow-sm" : "text-slate"}`}>
                {f} {f !== "all" && `(${leads.filter((l) => l.status === f).length})`}
              </button>
            ))}
          </div>
        </div>
        {list.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate">{leads.length ? "Nothing here." : "No kept posts yet. Run a search and press Keep on posts worth following up."}</p>
        ) : (
          <ul className={`divide-y divide-line ${pending ? "opacity-60" : ""}`}>
            {list.map((l) => (
              <li key={l.id} className="space-y-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <a href={l.url} target="_blank" rel="noopener noreferrer" onClick={() => l.status === "new" && run(() => setLeadStatus(l.id, "reviewed"))} className="font-medium hover:underline">
                      {l.title || l.url} <ExternalLink className="inline h-3.5 w-3.5 text-slate" />
                    </a>
                    <p className="mt-0.5 text-xs text-slate">
                      {l.host}{l.age ? ` · posted ${l.age}` : ""} · found {new Date(l.found_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}{l.query ? ` · search: ${l.query}` : ""}
                    </p>
                  </div>
                  <span className={`chip capitalize ${TONE[l.status]}`}>{l.status}</span>
                </div>
                {l.snippet && <p className="text-sm text-ink/80">{l.snippet}</p>}
                <div className="flex flex-wrap gap-2">
                  {(["reviewed", "replied", "ignored"] as const).filter((s) => s !== l.status).map((s) => (
                    <button key={s} disabled={pending} onClick={() => run(() => setLeadStatus(l.id, s))} className="btn-ghost py-1 text-xs capitalize">Mark {s}</button>
                  ))}
                  <button type="button" onClick={() => setOpenId(openId === l.id ? null : l.id)} className="btn-ghost py-1 text-xs">{openId === l.id ? "Hide reply text" : "Reply text"}</button>
                </div>
                {openId === l.id && rep && (
                  <div className="grid gap-4 rounded-xl bg-mist/60 p-3 lg:grid-cols-2">
                    <div><p className="label">Comment</p><CopyBox text={rep.reply} rows={4} /></div>
                    <div><p className="label">Private message</p><CopyBox text={rep.message} rows={6} /></div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
