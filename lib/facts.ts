import type { Property } from "./types";
import type { Dictionary } from "./i18n/dictionaries";
import { formatArea } from "./format";
import { FACING, FURNISHING, OWNERSHIP, POSSESSION, WATER_SOURCE, ZONING, optLabel, subTypeLabel } from "./options";

export type Fact = { label: string; value: string };

/** Only facts with a value are returned, so empty optional fields never show. */
export function buildFacts(p: Property, t: Dictionary, locale: "en" | "hi"): Fact[] {
  const f = t.property.fields;
  const yn = (b: boolean | null | undefined) => (b == null ? null : b ? t.property.yes : t.property.no);
  const area = (v: number | null | undefined) => formatArea(v, p.area_unit, locale);
  const floor =
    p.floor_no != null
      ? p.total_floors != null
        ? `${p.floor_no === 0 ? "G" : p.floor_no} ${t.property.of} ${p.total_floors}`
        : `${p.floor_no === 0 ? "G" : p.floor_no}`
      : p.total_floors != null
        ? `${p.total_floors}`
        : null;
  const parking = [
    p.covered_parking ? `${p.covered_parking} ${t.property.covered}` : null,
    p.open_parking ? `${p.open_parking} ${t.property.open}` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const rows: [string, string | null | undefined][] = [
    [f.sub_type, subTypeLabel(p.category, p.sub_type, locale)],
    [f.status, p.status !== "available" ? t.status[p.status] : null],
    [f.bhk, p.bhk != null ? `${p.bhk} BHK` : null],
    [f.carpet_area, area(p.carpet_area)],
    [f.built_up_area, area(p.built_up_area)],
    [f.super_built_up_area, area(p.super_built_up_area)],
    [f.plot_area, area(p.plot_area)],
    [f.bathrooms, p.bathrooms?.toString()],
    [f.balconies, p.balconies?.toString()],
    [f.washrooms, p.washrooms?.toString()],
    [f.floor, floor],
    [f.facing, optLabel(FACING, p.facing, locale)],
    [f.furnishing, optLabel(FURNISHING, p.furnishing, locale)],
    [f.parking, parking || null],
    [f.frontage_ft, p.frontage_ft != null ? `${p.frontage_ft} ft` : null],
    [f.property_age, p.property_age],
    [f.possession, optLabel(POSSESSION, p.possession, locale)],
    [f.available_from, p.available_from ? new Date(p.available_from).toLocaleDateString(locale === "hi" ? "hi-IN" : "en-IN", { dateStyle: "medium" }) : null],
    [f.zoning, optLabel(ZONING, p.zoning, locale)],
    [f.road_width_ft, p.road_width_ft != null ? `${p.road_width_ft} ft` : null],
    [f.corner_plot, yn(p.corner_plot)],
    [f.boundary_wall, yn(p.boundary_wall)],
    [f.water_source, optLabel(WATER_SOURCE, p.water_source, locale)],
    [f.electricity, yn(p.electricity)],
    [f.soil_notes, p.soil_notes],
    [f.ownership, optLabel(OWNERSHIP, p.ownership, locale)],
    [f.clear_title, yn(p.clear_title)],
    [f.oc_cc_status, p.oc_cc_status],
    [f.rera_no, p.rera_no],
  ];
  return rows.filter((r): r is [string, string] => !!r[1]).map(([label, value]) => ({ label, value }));
}

export function youtubeEmbed(url: string | null | undefined): string | null {
  if (!url) return null;
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

/** True when the exact pin may be shown: always on a private link, on a public page only if the owner ticked it. */
export const showsExact = (p: Property) => p.latitude != null && p.longitude != null && (p.show_exact_location || !!p.is_unlisted);

export function mapEmbed(p: Property): string | null {
  if (showsExact(p)) {
    const land = p.category === "plot" || p.category === "agricultural";
    return `https://maps.google.com/maps?q=${p.latitude},${p.longitude}&t=${land ? "k" : "m"}&z=${land ? 17 : 16}&output=embed`;
  }
  const area = [p.locality, p.city].filter(Boolean).join(", ");
  if (!area) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(area)}&z=13&output=embed`;
}
