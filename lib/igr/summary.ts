import type { Zone } from "./client";

const SQFT_PER_SQM = 10.7639;

export type RateSummary = {
  zones: number;
  flat_rate_sqft: number | null;
  land_rate_sqft: number | null;
  office_rate_sqft: number | null;
  shop_rate_sqft: number | null;
  flatRange: [number, number] | null;
  landRange: [number, number] | null;
};

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  const mid = s.length >> 1;
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
};
const sqft = (perSqm: number) => Math.round(perSqm / SQFT_PER_SQM);

/**
 * One figure per locality from its official sub-zones: the median of the zones that carry a
 * residential flat rate, quoted per square metre. Zones without a flat rate (no-development,
 * hill-slope, per-hectare land) are left out so they do not drag the land figure down.
 */
export function summarise(zones: Zone[], match?: string): RateSummary {
  const re = match ? new RegExp(match) : null;
  const used = zones.filter((z) => z.unit.includes("मीटर") && z.flat != null && (!re || re.test(z.description)));
  const flats = used.map((z) => z.flat!) ;
  const lands = used.filter((z) => z.land != null).map((z) => z.land!);
  const offices = used.filter((z) => z.office != null).map((z) => z.office!);
  const shops = used.filter((z) => z.shop != null).map((z) => z.shop!);
  return {
    zones: used.length,
    flat_rate_sqft: flats.length ? sqft(median(flats)) : null,
    land_rate_sqft: lands.length ? sqft(median(lands)) : null,
    office_rate_sqft: offices.length ? sqft(median(offices)) : null,
    shop_rate_sqft: shops.length ? sqft(median(shops)) : null,
    flatRange: flats.length ? [sqft(Math.min(...flats)), sqft(Math.max(...flats))] : null,
    landRange: lands.length ? [sqft(Math.min(...lands)), sqft(Math.max(...lands))] : null,
  };
}

/** "20262027" → "2026-27" */
export const yearLabel = (y: string) => (/^\d{8}$/.test(y) ? `${y.slice(0, 4)}-${y.slice(6)}` : y);

const inr = (n: number) => new Intl.NumberFormat("en-IN").format(n);

/** Stored with the rate so the site can say what the single figure stands for. */
export function summaryNote(s: RateSummary) {
  const parts = [`Median of ${s.zones} official zone${s.zones === 1 ? "" : "s"}`];
  if (s.flatRange) parts.push(`flats ₹${inr(s.flatRange[0])}–${inr(s.flatRange[1])}`);
  if (s.landRange) parts.push(`land ₹${inr(s.landRange[0])}–${inr(s.landRange[1])} per sq ft`);
  return parts.join(" · ");
}
