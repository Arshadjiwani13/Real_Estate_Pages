"use client";
import { startTransition, useActionState, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardPaste, CloudDownload, Download, Eye, EyeOff, Languages, Loader2, Pencil, Plus, Save, Trash2, X, XCircle } from "lucide-react";
import { deleteRate, englishRateNames, fetchOfficialRate, fetchYavatmalRate, fetchYavatmalZones, importRates, listYavatmalPlaces, saveRate, setAllRatesVisible, type RateImportRow } from "@/app/admin/actions";
import { IGR_LOCALITIES } from "@/lib/igr/localities";
import type { MarketRate } from "@/lib/types";
import { englishPlaceName, hasDevanagari } from "@/lib/translit";

const inr = (n: number | null) => (n == null ? "—" : "₹" + new Intl.NumberFormat("en-IN").format(n));

function RateForm({ rate, onDone }: { rate?: MarketRate; onDone: () => void }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (prev: { ok?: boolean; error?: string } | undefined, fd: FormData) => {
    const res = await saveRate(prev, fd);
    if (res.ok) {
      router.refresh();
      onDone();
    }
    return res;
  }, undefined);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="card grid gap-4 p-5 sm:grid-cols-3"
    >
      {rate && <input type="hidden" name="id" value={rate.id} />}
      <div><label className="label">City *</label><input name="city" required defaultValue={rate?.city ?? "Pune"} className="input" /></div>
      <div><label className="label">Locality *</label><input name="locality" required defaultValue={rate?.locality} placeholder="e.g. Viman Nagar" className="input" /></div>
      <div><label className="label">Rate year *</label><input name="rate_year" required defaultValue={rate?.rate_year ?? "2026-27"} className="input" /></div>
      <div><label className="label">Flat rate (₹ / sq ft)</label><input name="flat_rate_sqft" type="number" min={0} step="any" defaultValue={rate?.flat_rate_sqft ?? ""} className="input" /></div>
      <div><label className="label">Land rate (₹ / sq ft)</label><input name="land_rate_sqft" type="number" min={0} step="any" defaultValue={rate?.land_rate_sqft ?? ""} className="input" /></div>
      <div><label className="label">Zone no. (your reference)</label><input name="zone_ref" defaultValue={rate?.zone_ref ?? ""} className="input" /></div>
      <div><label className="label">Order</label><input name="display_order" type="number" defaultValue={rate?.display_order ?? 0} className="input" /></div>
      <label className="flex items-center gap-2 self-end pb-2.5 text-sm"><input type="checkbox" name="is_visible" defaultChecked={rate?.is_visible ?? true} className="h-4 w-4 accent-[#141414]" /> Show on website</label>
      <div className="flex items-center gap-2 self-end sm:justify-end">
        <button type="button" onClick={onDone} className="btn-ghost"><X className="h-4 w-4" /> Cancel</button>
        <button disabled={pending} className="btn-primary">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save</button>
      </div>
      <p className="text-[11px] text-slate sm:col-span-3">
        The official statement lists rates per square metre. To convert to per sq ft, divide by 10.764.
        {state?.error && <span className="ml-2 text-sm text-danger">{state.error}</span>}
      </p>
    </form>
  );
}

/** Major Pune and Pimpri-Chinchwad localities, used only as row names in the import template. */
const PUNE_LOCALITIES = [
  "Aundh", "Baner", "Balewadi", "Bavdhan", "Pashan", "Kothrud", "Karve Nagar", "Warje", "Erandwane", "Deccan Gymkhana",
  "Shivajinagar", "Model Colony", "Camp", "Koregaon Park", "Kalyani Nagar", "Viman Nagar", "Yerawada", "Kharadi",
  "Wadgaon Sheri", "Dhanori", "Lohegaon", "Wagholi", "Hadapsar", "Magarpatta", "Mundhwa", "Wanowrie", "NIBM Road",
  "Kondhwa", "Undri", "Bibwewadi", "Katraj", "Dhankawadi", "Sinhagad Road", "Hinjewadi", "Wakad", "Pimple Saudagar",
  "Pimple Nilakh", "Pimpri", "Chinchwad", "Nigdi", "Ravet", "Bhosari",
];

const num = (v: string | undefined) => {
  const c = (v ?? "").replace(/[₹,\s]|rs\.?|inr/gi, "");
  if (!c) return null;
  const x = Number(c);
  return Number.isFinite(x) && x >= 0 ? x : null;
};

/** Accepts rows copied from Excel / Google Sheets (tabs), or typed with commas, semicolons or |. */
function parseRows(text: string): { rows: RateImportRow[]; skipped: number } {
  const rows: RateImportRow[] = [];
  let skipped = 0;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const cells = (line.includes("\t") ? line.split("\t") : line.split(/[;|]|,(?!\d{2,3}(?:\D|$))/)).map((c) => c.trim());
    const [locality, flat, land, zone] = cells;
    const f = num(flat);
    const l = num(land);
    if (!locality || (f == null && l == null)) {
      skipped++;
      continue;
    }
    rows.push({ locality, flat: f, land: l, zone: zone || null });
  }
  return { rows, skipped };
}

function BulkImport({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [text, setText] = useState("");
  const [city, setCity] = useState("Pune");
  const [year, setYear] = useState("2026-27");
  const [unit, setUnit] = useState<"sqm" | "sqft">("sqm");
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, start] = useTransition();
  const { rows, skipped } = useMemo(() => parseRows(text), [text]);
  const toSqft = (v: number | null) => (v == null ? "—" : inr(Math.round(unit === "sqm" ? v / 10.7639 : v)));

  return (
    <div className="card space-y-4 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold">Import many localities at once</p>
          <p className="mt-1 text-xs leading-relaxed text-slate">
            Keep the rates in one Excel or Google Sheets file with four columns — <b>Locality, Flat rate, Land rate, Zone no.</b> (zone is optional).
            Select the rows, copy, and paste below. Localities that already exist are updated; new ones are added. Repeat once a year when the government revises the rates.
          </p>
        </div>
        <button type="button" onClick={onDone} className="btn-ghost shrink-0"><X className="h-4 w-4" /> Close</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="label">City</label><input value={city} onChange={(e) => setCity(e.target.value)} className="input" /></div>
        <div><label className="label">Rate year</label><input value={year} onChange={(e) => setYear(e.target.value)} className="input" /></div>
        <div>
          <label className="label">Figures are per</label>
          <select value={unit} onChange={(e) => setUnit(e.target.value as "sqm" | "sqft")} className="input">
            <option value="sqm">Square metre (as on the official statement)</option>
            <option value="sqft">Square foot</option>
          </select>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="btn-outline py-2 text-xs"
          onClick={() => {
            const csv = ["Locality,Flat rate per sq m,Land rate per sq m,Zone no.", ...PUNE_LOCALITIES.map((l) => `${l},,,`)].join("\n");
            const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
            Object.assign(document.createElement("a"), { href: url, download: "pune-ready-reckoner-template.csv" }).click();
            URL.revokeObjectURL(url);
          }}
        >
          <Download className="h-3.5 w-3.5" /> Download Pune template ({PUNE_LOCALITIES.length} localities)
        </button>
        <button type="button" className="btn-outline py-2 text-xs" onClick={() => setText(PUNE_LOCALITIES.map((l) => `${l}\t\t\t`).join("\n"))}>
          <ClipboardPaste className="h-3.5 w-3.5" /> Fill the box with Pune locality names
        </button>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={9}
        spellCheck={false}
        placeholder={"Viman Nagar\t85000\t62000\t12/45\nKharadi\t78000\t55000"}
        className="input font-mono text-xs"
      />
      {text.trim() && (
        <div className="rounded-xl border border-line">
          <p className="border-b border-line bg-mist/60 px-4 py-2 text-xs font-medium">
            {rows.length} row{rows.length === 1 ? "" : "s"} ready{skipped > 0 && ` · ${skipped} skipped (no rate entered, or a heading row)`} — shown as they will appear, in ₹ per sq ft
          </p>
          <div className="max-h-56 overflow-auto">
            <table className="w-full text-xs">
              <tbody className="divide-y divide-line">
                {rows.map((r, k) => (
                  <tr key={k}><td className="px-4 py-1.5 font-medium">{r.locality}</td><td className="px-3 py-1.5">Flat {toSqft(r.flat)}</td><td className="px-3 py-1.5">Land {toSqft(r.land)}</td><td className="px-3 py-1.5 text-slate">{r.zone ?? ""}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pending || rows.length === 0}
          className="btn-primary"
          onClick={() =>
            start(async () => {
              setMsg(null);
              const res = await importRates({ city, rate_year: year, unit, rows });
              if (res.error) setMsg({ error: res.error });
              else {
                setMsg({ ok: res.message ?? "Imported." });
                setText("");
                router.refresh();
              }
            })
          }
        >
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Import {rows.length || ""} rate{rows.length === 1 ? "" : "s"}
        </button>
        {msg?.error && <p className="text-sm text-danger">{msg.error}</p>}
        {msg?.ok && <p className="text-sm text-success">{msg.ok}</p>}
      </div>
    </div>
  );
}

type FetchState = { status: "waiting" | "working" | "done" | "failed"; text?: string };

/** Pulls rates straight from the official e-ASR page, one locality after another. */
function OfficialFetch({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [picked, setPicked] = useState<Set<string>>(() => new Set(IGR_LOCALITIES.map((l) => l.name)));
  const [state, setState] = useState<Record<string, FetchState>>({});
  const [running, setRunning] = useState(false);
  const total = picked.size;
  const finished = Object.values(state).filter((s) => s.status === "done" || s.status === "failed").length;
  const failed = Object.values(state).filter((s) => s.status === "failed").length;

  const run = async () => {
    setRunning(true);
    const names = IGR_LOCALITIES.map((l) => l.name).filter((n) => picked.has(n));
    setState(Object.fromEntries(names.map((n) => [n, { status: "waiting" }])));
    for (const name of names) {
      setState((s) => ({ ...s, [name]: { status: "working" } }));
      let res: Awaited<ReturnType<typeof fetchOfficialRate>>;
      try {
        res = await fetchOfficialRate(name);
      } catch {
        res = { error: "Request failed. Try again." };
      }
      setState((s) => ({
        ...s,
        [name]: res.ok
          ? { status: "done", text: `${res.zones} zones · flat ${inr(res.flat ?? null)} · land ${inr(res.land ?? null)} per sq ft · ${res.year}` }
          : { status: "failed", text: res.error },
      }));
    }
    setRunning(false);
    router.refresh();
  };

  return (
    <div className="card space-y-4 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold">Fetch Pune rates</p>
          <p className="mt-1 text-xs leading-relaxed text-slate">
            Reads the current Annual Statement of Rates from the IGR Maharashtra e-ASR page for each ticked locality and saves one figure per locality:
            the <b>median of its official sub-zones</b> that carry a residential flat rate, converted to ₹ per sq ft. The lowest and highest zone are kept alongside.
            Run it again after each yearly revision (normally 1 April). It takes about 5–10 seconds per locality.
          </p>
        </div>
        <button type="button" onClick={onDone} disabled={running} className="btn-ghost shrink-0"><X className="h-4 w-4" /> Close</button>
      </div>
      <div className="flex flex-wrap gap-2 text-xs">
        <button type="button" disabled={running} className="btn-outline py-1.5 text-xs" onClick={() => setPicked(new Set(IGR_LOCALITIES.map((l) => l.name)))}>Tick all</button>
        <button type="button" disabled={running} className="btn-outline py-1.5 text-xs" onClick={() => setPicked(new Set())}>Untick all</button>
      </div>
      <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
        {IGR_LOCALITIES.map((l) => {
          const s = state[l.name];
          return (
            <li key={l.name} className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 accent-[#141414]"
                disabled={running}
                checked={picked.has(l.name)}
                onChange={(e) => setPicked((prev) => { const n = new Set(prev); if (e.target.checked) n.add(l.name); else n.delete(l.name); return n; })}
              />
              <span className="min-w-0">
                <span className="font-medium">{l.name}</span>
                {s?.status === "working" && <Loader2 className="ml-2 inline h-3.5 w-3.5 animate-spin text-slate" />}
                {s?.status === "done" && <CheckCircle2 className="ml-2 inline h-3.5 w-3.5 text-success" />}
                {s?.status === "failed" && <XCircle className="ml-2 inline h-3.5 w-3.5 text-danger" />}
                {s?.text && <span className={`block text-[11px] ${s.status === "failed" ? "text-danger" : "text-slate"}`}>{s.text}</span>}
              </span>
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={running || total === 0} onClick={run} className="btn-primary">
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudDownload className="h-4 w-4" />}
          {running ? `Fetching ${finished} of ${total}…` : `Fetch ${total} localit${total === 1 ? "y" : "ies"}`}
        </button>
        {running && <p className="text-xs text-slate">Keep this page open until it finishes.</p>}
        {!running && finished > 0 && (
          <p className={`text-sm ${failed ? "text-danger" : "text-success"}`}>
            Finished: {finished - failed} saved{failed ? `, ${failed} failed (see the notes above; you can run those again)` : ". The table below and the home-page rates panel are updated"}.
          </p>
        )}
      </div>
    </div>
  );
}

type Place = { value: string; text: string };
const IS_TOWN = /यवतमाळ|यवतमाल|yavatmal|yawatmal/i;

function YavatmalFetch({ onDone }: { onDone: () => void }) {
  const router = useRouter();
  const [src, setSrc] = useState<{ district: string; taluka: string } | null>(null);
  const [places, setPlaces] = useState<Place[] | null>(null);
  const [names, setNames] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [state, setState] = useState<Record<string, FetchState>>({});
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<"list" | "run" | null>(null);
  const [split, setSplit] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const finished = Object.values(state).filter((s) => s.status === "done" || s.status === "failed").length;
  const failed = Object.values(state).filter((s) => s.status === "failed").length;

  const load = async () => {
    setBusy("list"); setErr(null);
    let res: Awaited<ReturnType<typeof listYavatmalPlaces>>;
    try { res = await listYavatmalPlaces(); } catch { res = { error: "Request failed. Try again." }; }
    if (res.ok && res.places && res.district && res.taluka) {
      setSrc({ district: res.district, taluka: res.taluka });
      setPlaces(res.places);
      setNames(Object.fromEntries(res.places.map((p) => [p.value, englishPlaceName(p.text)])));
      setPicked(new Set(res.places.filter((p) => IS_TOWN.test(p.text)).map((p) => p.value)));
    } else setErr(res.error ?? "Could not read the list.");
    setBusy(null);
  };

  const run = async () => {
    if (!src || !places) return;
    setBusy("run");
    const todo = places.filter((p) => picked.has(p.value) && names[p.value]?.trim());
    setState(Object.fromEntries(todo.map((p) => [p.value, { status: "waiting" }])));
    for (const p of todo) {
      setState((s) => ({ ...s, [p.value]: { status: "working" } }));
      let res: Awaited<ReturnType<typeof fetchYavatmalRate>>;
      try { res = split ? await fetchYavatmalZones(src.district, src.taluka, p.value, names[p.value]) : await fetchYavatmalRate(src.district, src.taluka, p.value, names[p.value]); } catch { res = { error: "Request failed. Try again." }; }
      setState((s) => ({
        ...s,
        [p.value]: res.ok
          ? { status: "done", text: split ? `${res.zones} zones saved as separate rows · ${res.year}` : `${res.zones} zones · flat ${inr(res.flat ?? null)} · land ${inr(res.land ?? null)} per sq ft · ${res.year}` }
          : { status: "failed", text: res.error },
      }));
    }
    setBusy(null);
    router.refresh();
  };

  const needle = q.trim().toLowerCase();
  const shown = (places ?? []).filter((p) => !needle || p.text.toLowerCase().includes(needle) || (names[p.value] ?? "").toLowerCase().includes(needle));

  return (
    <div className="card space-y-4 p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-semibold">Fetch Yavatmal rates</p>
          <p className="mt-1 text-xs leading-relaxed text-slate">
            Reads the list of places under Yavatmal taluka from the IGR Maharashtra e-ASR page. The list is every place the official page has for the taluka; the Yavatmal town divisions come pre-ticked, and <b>Tick shown</b> selects all the rest.
            Names are converted to English automatically (the official Marathi name stays beside each box); correct any spelling, then fetch. Each ticked place is saved under city <b>Yavatmal</b> as the median of its official zones. Places rated per hectare (most villages) have no flat rate and are skipped with a note.
          </p>
        </div>
        <button type="button" onClick={onDone} disabled={busy != null} className="btn-ghost shrink-0"><X className="h-4 w-4" /> Close</button>
      </div>
      {!places ? (
        <button type="button" onClick={load} disabled={busy != null} className="btn-primary">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudDownload className="h-4 w-4" />} {busy ? "Reading the official list…" : "Load the Yavatmal list"}
        </button>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${places.length} places`} className="input max-w-xs py-1.5 text-sm" />
            <button type="button" disabled={busy != null} className="btn-outline py-1.5 text-xs" onClick={() => setPicked(new Set(shown.map((p) => p.value)))}>Tick shown</button>
            <button type="button" disabled={busy != null} className="btn-outline py-1.5 text-xs" onClick={() => setPicked(new Set())}>Untick all</button>
            <button type="button" disabled={busy != null} className="btn-outline py-1.5 text-xs" onClick={() => setNames(Object.fromEntries(places.map((p) => [p.value, englishPlaceName(p.text)])))}>English names</button>
            <button type="button" disabled={busy != null} className="btn-outline py-1.5 text-xs" onClick={() => setNames(Object.fromEntries(places.map((p) => [p.value, p.text])))}>Official Marathi names</button>
          </div>
          <ul className="max-h-96 space-y-1.5 overflow-y-auto pr-2">
            {shown.map((p) => {
              const s = state[p.value];
              return (
                <li key={p.value} className="flex items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="mt-2.5 h-4 w-4 accent-[#141414]"
                    disabled={busy != null}
                    checked={picked.has(p.value)}
                    onChange={(e) => setPicked((prev) => { const n = new Set(prev); if (e.target.checked) n.add(p.value); else n.delete(p.value); return n; })}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <input
                        value={names[p.value] ?? ""}
                        onChange={(e) => setNames((n) => ({ ...n, [p.value]: e.target.value }))}
                        disabled={busy != null}
                        aria-label={`Name shown for ${p.text}`}
                        className="input max-w-xs py-1.5 text-sm"
                      />
                      <span className="text-xs text-slate">{p.text}</span>
                      {s?.status === "working" && <Loader2 className="h-3.5 w-3.5 animate-spin text-slate" />}
                      {s?.status === "done" && <CheckCircle2 className="h-3.5 w-3.5 text-success" />}
                      {s?.status === "failed" && <XCircle className="h-3.5 w-3.5 text-danger" />}
                    </span>
                    {s?.text && <span className={`block text-[11px] ${s.status === "failed" ? "text-danger" : "text-slate"}`}>{s.text}</span>}
                  </span>
                </li>
              );
            })}
          </ul>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4 accent-[#141414]" checked={split} disabled={busy != null} onChange={(e) => setSplit(e.target.checked)} />
            <span>
              <b>Save every official zone as its own row</b>
              <span className="block text-xs text-slate">
                For the ticked places, each zone on the official page becomes a separate locality (the main Yavatmal entry has about 250), named from the official description converted to English.
                Without this, each place is saved as one row with the median of its zones. A large place can take up to a minute.
              </span>
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={busy != null || picked.size === 0} onClick={run} className="btn-primary">
              {busy === "run" ? <Loader2 className="h-4 w-4 animate-spin" /> : <CloudDownload className="h-4 w-4" />}
              {busy === "run" ? `Fetching ${finished} of ${picked.size}…` : `Fetch ${picked.size} place${picked.size === 1 ? "" : "s"}`}
            </button>
            {busy == null && finished > 0 && <p className="text-sm text-slate">Finished: {finished - failed} saved{failed ? `, ${failed} not saved (see the notes above)` : ""}.</p>}
          </div>
        </>
      )}
      {err && <p className="text-sm text-danger">{err}</p>}
    </div>
  );
}

export function RatesManager({ rates }: { rates: MarketRate[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | "bulk" | "official" | "yavatmal" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      {editing === "new" ? (
        <RateForm onDone={() => setEditing(null)} />
      ) : editing === "bulk" ? (
        <BulkImport onDone={() => setEditing(null)} />
      ) : editing === "official" ? (
        <OfficialFetch onDone={() => setEditing(null)} />
      ) : editing === "yavatmal" ? (
        <YavatmalFetch onDone={() => setEditing(null)} />
      ) : (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setEditing("official")} className="btn-primary"><CloudDownload className="h-4 w-4" /> Fetch Pune rates</button>
          <button onClick={() => setEditing("yavatmal")} className="btn-primary"><CloudDownload className="h-4 w-4" /> Fetch Yavatmal rates</button>
          <button onClick={() => setEditing("bulk")} className="btn-outline"><ClipboardPaste className="h-4 w-4" /> Import from a sheet</button>
          <button onClick={() => setEditing("new")} className="btn-outline"><Plus className="h-4 w-4" /> Add one locality</button>
          {rates.some((r) => hasDevanagari(r.locality)) && (
            <button disabled={pending} onClick={() => start(async () => { const r = await englishRateNames(); setErr(r.error ?? r.message ?? null); router.refresh(); })} className="btn-outline"><Languages className="h-4 w-4" /> Convert names to English</button>
          )}
          {rates.length > 0 && (
            <>
              <button disabled={pending} onClick={() => start(async () => { const r = await setAllRatesVisible(true); setErr(r.error ?? null); router.refresh(); })} className="btn-ghost"><Eye className="h-4 w-4" /> Show all</button>
              <button disabled={pending} onClick={() => start(async () => { const r = await setAllRatesVisible(false); setErr(r.error ?? null); router.refresh(); })} className="btn-ghost"><EyeOff className="h-4 w-4" /> Hide all</button>
            </>
          )}
        </div>
      )}
      {err && <p className="text-sm text-danger">{err}</p>}
      <div className={`card overflow-x-auto ${pending ? "opacity-60" : ""}`}>
        {rates.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate">No rates yet. The rates panel is hidden on the website until you add one.</p>
        ) : (
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-mist/60 text-left text-xs uppercase tracking-wide text-slate">
              <tr><th className="px-4 py-3 font-medium">Locality</th><th className="px-3 py-3 font-medium">Flat / sq ft</th><th className="px-3 py-3 font-medium">Land / sq ft</th><th className="px-3 py-3 font-medium">Year</th><th className="px-3 py-3 font-medium">Shown</th><th /></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rates.map((r) =>
                editing === r.id ? (
                  <tr key={r.id}><td colSpan={6} className="p-3"><RateForm rate={r} onDone={() => setEditing(null)} /></td></tr>
                ) : (
                  <tr key={r.id}>
                    <td className="px-4 py-3"><span className="font-medium">{r.locality}</span> <span className="text-slate">· {r.city}</span></td>
                    <td className="px-3 py-3">{inr(r.flat_rate_sqft)}</td>
                    <td className="px-3 py-3">{inr(r.land_rate_sqft)}</td>
                    <td className="px-3 py-3">{r.rate_year}</td>
                    <td className="px-3 py-3">{r.is_visible ? "Yes" : "Hidden"}</td>
                    <td className="px-3 py-3 text-right">
                      <button className="rounded-md p-2 hover:bg-mist" title="Edit" onClick={() => setEditing(r.id)}><Pencil className="h-4 w-4" /></button>
                      <button
                        className="rounded-md p-2 text-danger hover:bg-danger/10"
                        title="Delete"
                        onClick={() =>
                          confirm(`Delete the rate for ${r.locality}?`) &&
                          start(async () => {
                            const res = await deleteRate(r.id);
                            setErr(res.error ?? null);
                            router.refresh();
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
