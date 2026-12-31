"use client";
import { useState } from "react";
import type { GroupStats } from "@/lib/commercial/stats";

const INK = "#141414";
const OUTLIER = "#b4443a";
const MEDIAN = "#bd3d26";
const fmt = (n: number) => new Intl.NumberFormat("en-IN", { maximumFractionDigits: n < 100 ? 1 : 0 }).format(n);
const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);

/**
 * Strip chart of ₹ per sq ft: one dot per listing, the lowest–highest band and median from listings that are not outliers,
 * outliers in red with a ring, and the Ready Reckoner rate as a dashed line.
 */
export function CommercialChart({ g, unit, benchmark }: { g: GroupStats; unit: string; benchmark: number | null }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!g.points.length) return null;
  const W = 640, H = 128, L = 16, R = 16, top = 26, bottom = 30;
  const values = [...g.points.map((p) => p.rate), ...(benchmark ? [benchmark] : [])];
  let lo = Math.min(...values), hi = Math.max(...values);
  if (lo === hi) { lo *= 0.9; hi *= 1.1; }
  const pad = (hi - lo) * 0.06;
  lo = Math.max(0, lo - pad); hi += pad;
  const x = (v: number) => L + ((v - lo) / (hi - lo)) * (W - L - R);
  const mid = top + (H - top - bottom) / 2;
  const jitter = (i: number) => ((i * 37) % 7 - 3) * 4.5;
  // Round tick values (1, 2 or 5 × a power of ten) inside the range.
  const raw = (hi - lo) / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const ticks: number[] = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const p = hover != null ? g.points[hover] : null;

  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`₹ per sq ft${unit}: ${g.n} listings`} onMouseLeave={() => setHover(null)}>
        {ticks.map((t, i) => (
          <g key={i}>
            <line x1={x(t)} x2={x(t)} y1={top - 6} y2={H - bottom} stroke={INK} strokeOpacity={0.07} />
            <text x={x(t)} y={H - bottom + 16} textAnchor="middle" fontSize={11} fill="#6b6b6b">{fmt(t)}</text>
          </g>
        ))}
        {g.lowest != null && g.highest != null && (
          <rect x={x(g.lowest)} y={mid - 14} width={Math.max(2, x(g.highest) - x(g.lowest))} height={28} rx={4} fill={INK} fillOpacity={0.06} />
        )}
        {benchmark != null && (
          <g>
            <line x1={x(benchmark)} x2={x(benchmark)} y1={top - 8} y2={H - bottom} stroke={INK} strokeWidth={1.5} strokeDasharray="4 4" />
            <text x={x(benchmark)} y={top - 12} textAnchor={x(benchmark) > W - 90 ? "end" : x(benchmark) < 90 ? "start" : "middle"} fontSize={11} fill="#3a3a3a">Govt. rate {fmt(benchmark)}</text>
          </g>
        )}
        {g.median != null && (
          <g>
            <line x1={x(g.median)} x2={x(g.median)} y1={mid - 20} y2={mid + 20} stroke={MEDIAN} strokeWidth={2} />
            {benchmark == null || Math.abs(x(benchmark) - x(g.median)) > 90 ? (
              <text x={x(g.median)} y={top - 12} textAnchor={x(g.median) > W - 90 ? "end" : x(g.median) < 90 ? "start" : "middle"} fontSize={11} fontWeight={600} fill="#3a3a3a">Median {fmt(g.median)}</text>
            ) : null}
          </g>
        )}
        {g.points.map((pt, i) => (
          <g key={pt.url + i} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} style={{ cursor: "pointer", outline: "none" }}>
            <circle cx={x(pt.rate)} cy={mid + jitter(i)} r={12} fill="transparent" />
            <circle cx={x(pt.rate)} cy={mid + jitter(i)} r={hover === i ? 6 : 4.5} fill={pt.outlier ? OUTLIER : INK} fillOpacity={pt.outlier ? 1 : 0.72} stroke="#fff" strokeWidth={2} />
            {pt.outlier && <circle cx={x(pt.rate)} cy={mid + jitter(i)} r={8.5} fill="none" stroke={OUTLIER} strokeWidth={1.5} />}
          </g>
        ))}
      </svg>
      {p && (
        <div className="pointer-events-none absolute z-10 w-64 -translate-x-1/2 rounded-lg bg-ink p-3 text-xs text-white shadow-lg" style={{ left: `${(x(p.rate) / W) * 100}%`, top: -8, transform: "translate(-50%, -100%)" }}>
          <p className="line-clamp-2 font-medium">{p.title}</p>
          <p className="mt-1 text-white/70">{p.site}{p.manual ? " · added by you" : ""}</p>
          <p className="mt-1">{fmt(p.areaSqft)} sq ft{p.basis ? ` (${p.basis})` : ""} · {inr(p.price)}{unit.includes("month") ? " / month" : ""}</p>
          <p className="font-semibold">₹{fmt(p.rate)} per sq ft{unit}{p.outlier ? " · outlier, left out" : ""}</p>
        </div>
      )}
      <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate">
        <span><span className="inline-block h-2 w-2 rounded-full bg-ink/70 align-middle" /> listing</span>
        {g.outliers > 0 && <span><span className="inline-block h-2 w-2 rounded-full align-middle" style={{ background: OUTLIER }} /> outlier (left out of figures)</span>}
        {g.median != null && <span><span className="inline-block h-3 w-0.5 align-middle" style={{ background: MEDIAN }} /> median</span>}
        {benchmark != null && <span>┆ Ready Reckoner rate</span>}
        <span>grey band: lowest to highest</span>
      </p>
    </div>
  );
}
