"use client";
import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import type { MarketRate } from "@/lib/types";

export type RateExplorerLabels = {
  eyebrow: string;
  title: string;
  sub: string;
  flat: string;
  land: string;
  perSqft: string;
  search: string;
  upTo: string;
  showing: string; // "{n} of {total} localities"
  lowest: string;
  highest: string;
  median: string;
  zones: string; // "{n} official zones"
  yearText: string[]; // parallel to rates
  note: string;
  source: string;
  none: string;
  allCities: string;
  sample?: string;
};

type Metric = "flat" | "land";
const SOURCE_URL = "https://easr.igrmaharashtra.gov.in/eASRCommon.aspx?hDistName=Pune";
const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
const num = (s: string) => Number(s.replace(/,/g, ""));

/** The fetched rows carry their zone range as text: "Median of 32 official zones · flats ₹4,693–9,815 · land ₹…". */
function detail(r: MarketRate) {
  const z = r.zone_ref ?? "";
  const f = /flats ₹([\d,]+)–([\d,]+)/.exec(z);
  const l = /land ₹([\d,]+)–([\d,]+)/.exec(z);
  const n = /Median of (\d+)/.exec(z);
  const o = /^Official zone [^·]*· (.*)$/.exec(z);
  return {
    official: o ? o[1] : null,
    zones: n ? Number(n[1]) : null,
    flat: f ? ([num(f[1]), num(f[2])] as [number, number]) : null,
    land: l ? ([num(l[1]), num(l[2])] as [number, number]) : null,
  };
}

function RangeBar({ value, range, scale, labels }: { value: number; range: [number, number] | null; scale: [number, number]; labels: RateExplorerLabels }) {
  const pos = (v: number) => `${Math.max(0, Math.min(100, ((v - scale[0]) / Math.max(1, scale[1] - scale[0])) * 100))}%`;
  const [lo, hi] = range ?? [value, value];
  return (
    <div className="mt-4">
      <div className="relative h-2 rounded-full bg-ink/10">
        <div className="absolute inset-y-0 rounded-full bg-accent/35" style={{ left: pos(lo), right: `calc(100% - ${pos(hi)})` }} />
        <div className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-accent shadow" style={{ left: pos(value) }} title={labels.median} />
      </div>
      {range && lo !== hi && (
        <div className="mt-2 flex justify-between text-[11px] text-slate">
          <span>{labels.lowest} {inr(lo)}</span>
          <span>{labels.highest} {inr(hi)}</span>
        </div>
      )}
    </div>
  );
}

export function RateExplorer({ rates, labels }: { rates: MarketRate[]; labels: RateExplorerLabels }) {
  const [metric, setMetric] = useState<Metric>("flat");
  const [q, setQ] = useState("");
  const [cap, setCap] = useState<number | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [city, setCity] = useState<string | null>(null);
  const cities = useMemo(() => [...new Set(rates.map((r) => r.city))], [rates]);

  const val = (r: MarketRate) => (metric === "flat" ? r.flat_rate_sqft : r.land_rate_sqft);
  const sorted = useMemo(
    () => rates.filter((r) => !city || r.city === city).filter((r) => (metric === "flat" ? r.flat_rate_sqft : r.land_rate_sqft) != null).sort((a, b) => (metric === "flat" ? b.flat_rate_sqft! - a.flat_rate_sqft! : b.land_rate_sqft! - a.land_rate_sqft!)),
    [rates, metric, city],
  );
  if (!rates.length) return null;

  const values = sorted.map((r) => val(r)!);
  const max = Math.max(...values, 1);
  const min = Math.min(...values, max);
  const step = max - min > 4000 ? 100 : 50;
  const sliderMin = Math.floor(min / step) * step;
  const sliderMax = Math.ceil(max / step) * step;
  const limit = cap == null ? sliderMax : Math.max(sliderMin, Math.min(sliderMax, cap));
  const needle = q.trim().toLowerCase();
  const list = sorted.filter((r) => !needle || r.locality.toLowerCase().includes(needle) || r.city.toLowerCase().includes(needle));
  const within = list.filter((r) => val(r)! <= limit);
  const current = sorted.find((r) => r.id === picked) ?? within[0] ?? list[0] ?? sorted[0];
  const k = current ? rates.indexOf(current) : -1;
  const d = current ? detail(current) : null;

  // One shared scale per measure, so range bars are comparable between localities.
  const scaleOf = (m: Metric): [number, number] => {
    const all = rates.flatMap((r) => {
      const v = m === "flat" ? r.flat_rate_sqft : r.land_rate_sqft;
      const rg = detail(r)[m];
      return v == null ? [] : rg ? [v, rg[0], rg[1]] : [v];
    });
    return all.length ? [Math.min(...all), Math.max(...all)] : [0, 1];
  };

  return (
    <section aria-label={labels.title} className="border-y border-ink/10 bg-white">
      <div className="container-x py-16 lg:py-24">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="eyebrow mb-3 flex items-center gap-2">
              {labels.eyebrow}
              {labels.sample && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-medium normal-case tracking-normal text-ink">{labels.sample}</span>}
            </p>
            <h2 className="font-display text-4xl sm:text-5xl">{labels.title}</h2>
            <p className="mt-3 text-slate">{labels.sub}</p>
          </div>
          <div className="flex rounded-full bg-mist p-1 text-sm font-medium" role="tablist">
            {(["flat", "land"] as const).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={metric === m}
                onClick={() => { setMetric(m); setCap(null); }}
                className={`rounded-full px-5 py-2 transition ${metric === m ? "bg-ink text-white" : "text-slate hover:text-ink"}`}
              >
                {m === "flat" ? labels.flat : labels.land}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-8 lg:grid-cols-[1.25fr_0.75fr]">
          {/* Detail card (first on phones) */}
          {current && d && (
            <aside className="order-1 lg:order-2">
              <div className="rounded-[1.75rem] bg-paper p-6 sm:p-8 lg:sticky lg:top-24">
                <p className="text-xs font-medium uppercase tracking-[0.18em] text-slate">{current.city}</p>
                <h3 className={`font-display mt-1 break-words ${current.locality.length > 28 ? "text-xl sm:text-2xl" : "text-3xl sm:text-4xl"}`}>{current.locality}</h3>
                {d.official && <p className="mt-2 text-xs leading-relaxed text-slate">{d.official}</p>}
                {(["flat", "land"] as const).map((m) => {
                  const v = m === "flat" ? current.flat_rate_sqft : current.land_rate_sqft;
                  if (v == null) return null;
                  return (
                    <div key={m} className="mt-7">
                      <p className="label !mb-1">{m === "flat" ? labels.flat : labels.land}</p>
                      <p className={`font-display leading-none ${m === metric ? "text-5xl text-accent" : "text-3xl"}`}>
                        {inr(v)} <span className="font-sans text-sm font-normal tracking-normal text-slate">{labels.perSqft}</span>
                      </p>
                      <RangeBar value={v} range={d[m]} scale={scaleOf(m)} labels={labels} />
                    </div>
                  );
                })}
                <p className="mt-7 border-t border-ink/10 pt-4 text-xs leading-relaxed text-slate">
                  {k >= 0 && labels.yearText[k]}
                  {d.zones ? ` · ${labels.zones.replace("{n}", String(d.zones))}` : ""}. {labels.note}{" "}
                  <a href={SOURCE_URL} target="_blank" rel="noopener noreferrer" className="underline">{labels.source}</a>
                </p>
              </div>
            </aside>
          )}

          {/* Controls and bars */}
          <div className="order-2 min-w-0 lg:order-1">
            {cities.length > 1 && (
              <div className="mb-5 flex flex-wrap gap-2 text-sm">
                {[null, ...cities].map((c) => (
                  <button
                    key={c ?? "all"}
                    type="button"
                    aria-pressed={city === c}
                    onClick={() => { setCity(c); setCap(null); setPicked(null); }}
                    className={`rounded-full border px-4 py-1.5 transition ${city === c ? "border-ink bg-ink text-white" : "border-ink/15 text-slate hover:border-ink/40 hover:text-ink"}`}
                  >
                    {c ?? labels.allCities}
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-[1fr_1.2fr] sm:items-end">
              <label className="relative block">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={labels.search} className="input !rounded-full !pl-10" />
              </label>
              <label className="block">
                <span className="mb-1.5 flex justify-between text-xs text-slate">
                  <span>{labels.upTo}</span>
                  <span className="font-semibold text-ink">{inr(limit)} {labels.perSqft}</span>
                </span>
                <input
                  type="range"
                  min={sliderMin}
                  max={sliderMax}
                  step={step}
                  value={limit}
                  onChange={(e) => { setCap(Number(e.target.value)); setPicked(null); }}
                  className="h-2 w-full cursor-pointer appearance-none rounded-full bg-ink/10 accent-[#c8432b]"
                  aria-label={labels.upTo}
                />
              </label>
            </div>
            <p className="mt-4 text-xs text-slate">{labels.showing.replace("{n}", String(within.length)).replace("{total}", String(sorted.length))}</p>

            <ul className="mt-3 max-h-[26rem] space-y-1 overflow-y-auto pr-2 lg:max-h-[34rem]">
              {list.length === 0 && <li className="py-8 text-center text-sm text-slate">{labels.none}</li>}
              {list.map((r) => {
                const v = val(r)!;
                const on = v <= limit;
                const sel = current?.id === r.id;
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setPicked(r.id)}
                      aria-pressed={sel}
                      className={`group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-xl px-4 py-2.5 text-left text-sm transition ${sel ? "ring-2 ring-ink" : "hover:ring-1 hover:ring-ink/30"} ${on ? "" : "opacity-35"}`}
                    >
                      <span className={`absolute inset-y-0 left-0 rounded-xl transition-all ${sel ? "bg-accent/30" : "bg-accent/12 group-hover:bg-accent/20"}`} style={{ width: `${Math.max(6, (v / max) * 100)}%` }} aria-hidden="true" />
                      <span className="relative truncate font-medium">{r.locality}{cities.length > 1 && !city && <span className="ml-2 text-xs font-normal text-slate">{r.city}</span>}</span>
                      <span className="relative shrink-0 tabular-nums">
                        <span className="font-display text-base">{inr(v)}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
