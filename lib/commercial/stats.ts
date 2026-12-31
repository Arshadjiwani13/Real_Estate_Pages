import type { Listing } from "./parse";

export type Confidence = "reliable" | "indicative" | "low" | "insufficient";

export type GroupStats = {
  n: number;
  sites: number;
  confidence: Confidence;
  /** Listings kept, each marked as outlier or not, sorted by rate. */
  points: (Listing & { outlier: boolean })[];
  /** Figures without outliers. Average only from n ≥ 10 (indicative or better). */
  median: number | null;
  average: number | null;
  lowest: number | null;
  highest: number | null;
  outliers: number;
  duplicates: number;
  basisMixed: boolean;
};

export const confidenceOf = (n: number): Confidence => (n >= 30 ? "reliable" : n >= 10 ? "indicative" : n >= 5 ? "low" : "insufficient");

const median = (xs: number[]) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** Linear-interpolated quantile of a sorted list. */
const quantile = (s: number[], q: number) => {
  const pos = (s.length - 1) * q;
  const lo = Math.floor(pos), hi = Math.ceil(pos);
  return s[lo] + (s[hi] - s[lo]) * (pos - lo);
};

/** Same property listed twice (often by different brokers or sites): area and price within 2%. Manual entries win. */
export function dedupe(list: Listing[]) {
  const kept: Listing[] = [];
  const sorted = [...list].sort((a, b) => Number(!!b.manual) - Number(!!a.manual));
  for (const l of sorted) {
    const near = (a: number, b: number) => Math.abs(a - b) <= 0.02 * Math.max(a, b);
    if (!kept.some((k) => k.kind === l.kind && k.deal === l.deal && near(k.areaSqft, l.areaSqft) && near(k.price, l.price))) kept.push(l);
  }
  return { kept, duplicates: list.length - kept.length };
}

/** Outliers: Tukey fences (1.5 × interquartile range) from 8 listings; below that, more than 2× or under half the median. */
export function outlierFlags(rates: number[]): boolean[] {
  if (rates.length < 3) return rates.map(() => false);
  const s = [...rates].sort((a, b) => a - b);
  if (rates.length >= 8) {
    const q1 = quantile(s, 0.25), q3 = quantile(s, 0.75), iqr = q3 - q1;
    return rates.map((r) => r < q1 - 1.5 * iqr || r > q3 + 1.5 * iqr);
  }
  const m = median(s)!;
  return rates.map((r) => r > 2 * m || r < 0.5 * m);
}

export function groupStats(list: Listing[]): GroupStats {
  const { kept, duplicates } = dedupe(list);
  const flags = outlierFlags(kept.map((l) => l.rate));
  const points = kept.map((l, i) => ({ ...l, outlier: flags[i] })).sort((a, b) => a.rate - b.rate);
  const clean = points.filter((p) => !p.outlier).map((p) => p.rate);
  const n = kept.length;
  const confidence = confidenceOf(n);
  const round = (v: number | null) => (v == null ? null : Math.round(v * 100) / 100);
  const bases = new Set(kept.map((k) => k.basis ?? "unstated"));
  return {
    n,
    sites: new Set(kept.map((k) => (k.manual ? "added by you" : k.site))).size,
    confidence,
    points,
    median: confidence === "insufficient" ? null : round(median(clean)),
    average: confidence === "reliable" || confidence === "indicative" ? round(clean.reduce((a, b) => a + b, 0) / (clean.length || 1)) : null,
    lowest: confidence === "insufficient" || !clean.length ? null : Math.min(...clean),
    highest: confidence === "insufficient" || !clean.length ? null : Math.max(...clean),
    outliers: points.filter((p) => p.outlier).length,
    duplicates,
    basisMixed: bases.size > 1,
  };
}
