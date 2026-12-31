"use client";
import { useEffect, useState, useTransition } from "react";
import { AlertTriangle, ExternalLink, Loader2, Plus, Search, Trash2 } from "lucide-react";
import { addCommercialListing, deleteCommercialListing, listCommercialListings, runCommercialSearch, type CommercialGroupKey, type CommercialResult } from "@/app/admin/actions";
import type { Confidence, GroupStats } from "@/lib/commercial/stats";
import { CommercialChart } from "./CommercialChart";

const GROUPS: { key: CommercialGroupKey; title: string; unit: string }[] = [
  { key: "office-sale", title: "Offices for sale", unit: "" },
  { key: "office-rent", title: "Offices for rent", unit: " per month" },
  { key: "shop-sale", title: "Shops for sale", unit: "" },
  { key: "shop-rent", title: "Shops for rent", unit: " per month" },
];

const BADGE: Record<Confidence, { label: string; tone: string; note: (n: number) => string }> = {
  reliable: { label: "Reliable", tone: "bg-success/15 text-success", note: (n) => `Based on ${n} listings.` },
  indicative: { label: "Indicative", tone: "bg-amber-100 text-amber-900", note: (n) => `Indicative only: based on ${n} listings (30 or more needed for a reliable figure).` },
  low: { label: "Low sample", tone: "bg-danger/10 text-danger", note: (n) => `Only ${n} listings: range and median shown, no average.` },
  insufficient: { label: "Not enough data", tone: "bg-mist text-slate", note: (n) => (n ? `Only ${n} listing${n === 1 ? "" : "s"}: listed below, no figures.` : "No listings found.") },
};

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: n < 100 ? 1 : 0 }).format(n);
const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);

function GroupCard({ title, unit, g, benchmark }: { title: string; unit: string; g: GroupStats; benchmark: number | null }) {
  const b = BADGE[g.confidence];
  const stat = (label: string, v: number | null) => (
    <div>
      <p className="label !mb-0.5">{label}</p>
      <p className="font-display text-xl">{v == null ? "—" : `₹${fmt(v)}`}</p>
    </div>
  );
  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">{title}</h2>
          <p className="text-xs text-slate">₹ per sq ft{unit} · {g.n} listing{g.n === 1 ? "" : "s"} from {g.sites} source{g.sites === 1 ? "" : "s"}</p>
        </div>
        <span className={`chip ${b.tone}`}>{g.confidence !== "reliable" && <AlertTriangle className="h-3 w-3" />} {b.label}</span>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {stat("Median", g.median)}
        {stat("Average", g.average)}
        {stat("Lowest", g.lowest)}
        {stat("Highest", g.highest)}
      </div>
      <CommercialChart g={g} unit={unit} benchmark={benchmark} />
      <ul className="list-disc space-y-0.5 pl-4 text-xs text-slate">
        <li>{b.note(g.n)}</li>
        {g.outliers > 0 && <li>{g.outliers} outlier{g.outliers === 1 ? "" : "s"} shown in red and left out of the figures.</li>}
        {g.duplicates > 0 && <li>{g.duplicates} duplicate listing{g.duplicates === 1 ? "" : "s"} (same area and price) counted once.</li>}
        {g.basisMixed && <li>Areas mix carpet, built-up and super built-up (or unstated), which can differ by 20–40%.</li>}
        {benchmark != null && <li>Govt. Ready Reckoner {unit ? "sale" : ""} rate for comparison: ₹{fmt(benchmark)} per sq ft (median of official zones).</li>}
      </ul>
      {g.points.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate">
              <tr><th className="py-2 pr-2 font-medium">Listing</th><th className="px-2 font-medium">Area</th><th className="px-2 font-medium">Price</th><th className="px-2 font-medium">₹ / sq ft</th></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {g.points.map((p, i) => (
                <tr key={p.url + i} className={p.outlier ? "bg-danger/5" : ""}>
                  <td className="max-w-[280px] py-2 pr-2">
                    {p.url ? (
                      <a href={p.url} target="_blank" rel="noopener noreferrer nofollow" className="line-clamp-1 hover:underline">{p.title} <ExternalLink className="inline h-3 w-3 text-slate" /></a>
                    ) : <span className="line-clamp-1">{p.title}</span>}
                    <span className="text-xs text-slate">{p.site}{p.manual ? " · added by you" : ""}{p.age ? ` · ${p.age}` : ""}{p.outlier ? " · outlier" : ""}</span>
                  </td>
                  <td className="whitespace-nowrap px-2">{fmt(p.areaSqft)} sq ft{p.basis ? <span className="block text-[11px] text-slate">{p.basis}</span> : null}</td>
                  <td className="whitespace-nowrap px-2">{inr(p.price)}{unit ? " /mo" : ""}</td>
                  <td className={`whitespace-nowrap px-2 font-medium ${p.outlier ? "text-danger" : ""}`}>₹{fmt(p.rate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

type ManualRow = Awaited<ReturnType<typeof listCommercialListings>>["rows"][number];

function ManualListings({ locality, onChange }: { locality: string; onChange: () => void }) {
  const [rows, setRows] = useState<ManualRow[]>([]);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [f, setF] = useState({ kind: "office", deal: "rent", price: "", area: "", basis: "", url: "", note: "" });
  const load = () => listCommercialListings(locality).then((r) => { setRows(r.rows); setErr(r.error ?? null); });
  useEffect(() => { load(); }, [locality]); // eslint-disable-line react-hooks/exhaustive-deps
  const num = (s: string) => Number(s.replace(/[,\s₹]/g, ""));

  return (
    <section className="card space-y-3 p-5">
      <div>
        <h2 className="font-semibold">Add a listing by hand</h2>
        <p className="text-xs text-slate">For listings from WhatsApp groups, brokers, Facebook or anywhere the search cannot reach. Saved for {locality} and included in the figures as “added by you”. For rent, enter the monthly rent.</p>
      </div>
      <form
        className="grid gap-2 sm:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          start(async () => {
            const r = await addCommercialListing({ locality, kind: f.kind, deal: f.deal, price: num(f.price), area: num(f.area), basis: f.basis, url: f.url, note: f.note });
            if (r.error) return setErr(r.error);
            setErr(null);
            setF({ ...f, price: "", area: "", url: "", note: "" });
            await load();
            onChange();
          });
        }}
      >
        <select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })} className="input py-2 text-sm"><option value="office">Office</option><option value="shop">Shop / showroom</option></select>
        <select value={f.deal} onChange={(e) => setF({ ...f, deal: e.target.value })} className="input py-2 text-sm"><option value="rent">For rent</option><option value="sale">For sale</option></select>
        <input value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} inputMode="numeric" placeholder={f.deal === "rent" ? "Monthly rent ₹" : "Price ₹"} className="input py-2 text-sm" required />
        <input value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} inputMode="numeric" placeholder="Area sq ft" className="input py-2 text-sm" required />
        <select value={f.basis} onChange={(e) => setF({ ...f, basis: e.target.value })} className="input py-2 text-sm"><option value="">Area basis: not stated</option><option value="carpet">Carpet</option><option value="built-up">Built-up</option><option value="super built-up">Super built-up</option></select>
        <input value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} placeholder="Link (optional)" className="input py-2 text-sm sm:col-span-2" />
        <input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Note, e.g. building name" className="input py-2 text-sm" />
        <button disabled={pending} className="btn-primary py-2 text-sm sm:col-span-4 sm:justify-self-start">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Save listing</button>
      </form>
      {err && <p className="text-xs text-danger">{err}</p>}
      {rows.length > 0 && (
        <ul className="divide-y divide-line text-sm">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center justify-between gap-2 py-2">
              <span className="min-w-0 truncate">{r.kind === "office" ? "Office" : "Shop"} · {r.deal} · {fmt(Number(r.area_sqft))} sq ft · {inr(Number(r.price))}{r.deal === "rent" ? " /mo" : ""}{r.note ? ` · ${r.note}` : ""}</span>
              <button type="button" onClick={() => start(async () => { await deleteCommercialListing(r.id); await load(); onChange(); })} className="rounded-md p-1.5 text-danger hover:bg-danger/10" title="Delete"><Trash2 className="h-4 w-4" /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function CommercialSearch({ localities, configured }: { localities: string[]; configured: boolean }) {
  const [locality, setLocality] = useState(localities[0] ?? "");
  const [res, setRes] = useState<CommercialResult | null>(null);
  const [pending, start] = useTransition();
  const run = () => start(async () => { setRes(await runCommercialSearch(locality).catch(() => ({ error: "The search did not finish. Try again." }))); });

  return (
    <div className="space-y-6">
      {!configured && <p className="rounded-xl bg-accent-soft p-3 text-sm">The web search key is not set yet. Add <b>BRAVE_SEARCH_API_KEY</b> in Vercel → Settings → Environment Variables and redeploy. Hand-added listings still work.</p>}
      <div className="card flex flex-wrap items-end gap-3 p-5">
        <label className="min-w-[220px] flex-1">
          <span className="label">Pune locality</span>
          <select value={locality} onChange={(e) => { setLocality(e.target.value); setRes(null); }} className="input">
            {localities.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
        </label>
        <button type="button" onClick={run} disabled={pending || !locality} className="btn-primary">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />} {pending ? "Searching (about 25 seconds)…" : "Run search"}
        </button>
        <p className="w-full text-xs text-slate">Each run makes 16 web searches (free plan: about 2,000 a month, so about 120 runs). Results are read and shown, not saved.</p>
      </div>

      {res?.error && <p className="rounded-xl bg-danger/10 p-3 text-sm text-danger">{res.error}</p>}
      {res?.ok && res.groups && (
        <>
          <div className="text-sm text-slate">
            <p><b className="text-ink">{res.locality}</b>: {res.results} search results read, {Object.values(res.groups).reduce((a, g) => a + g.n, 0)} usable listings{res.manual ? ` (incl. ${res.manual} added by you)` : ""}.</p>
            {res.rejected && Object.keys(res.rejected).length > 0 && (
              <p className="mt-1 text-xs">Left out: {Object.entries(res.rejected).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(" · ")}.</p>
            )}
            {res.errors && res.errors.length > 0 && <ul className="mt-1 list-disc pl-4 text-xs text-danger">{res.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
            <p className="mt-1 text-xs">Asking prices from listings, not registered transaction prices.</p>
          </div>
          <div className="grid gap-5 xl:grid-cols-2">
            {GROUPS.map((gr) => (
              <GroupCard key={gr.key} title={gr.title} unit={gr.unit} g={res.groups![gr.key]} benchmark={gr.unit ? null : gr.key.startsWith("office") ? res.benchmark?.office ?? null : res.benchmark?.shop ?? null} />
            ))}
          </div>
        </>
      )}
      {locality && <ManualListings locality={locality} onChange={() => res?.ok && run()} />}
    </div>
  );
}
