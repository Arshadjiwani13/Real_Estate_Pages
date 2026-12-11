import type { Property } from "./types";
import { AREA_UNITS, optLabel } from "./options";

/** ₹ in Indian style: 85,00,000 → "₹85 Lakh", 1,25,00,000 → "₹1.25 Cr" */
export function formatINRShort(value: number | null | undefined, locale: "en" | "hi" = "en"): string {
  if (value == null) return "";
  const cr = locale === "hi" ? "करोड़" : "Cr";
  const lakh = locale === "hi" ? "लाख" : "Lakh";
  if (value >= 1_00_00_000) return `₹${trim(value / 1_00_00_000)} ${cr}`;
  if (value >= 1_00_000) return `₹${trim(value / 1_00_000)} ${lakh}`;
  return formatINR(value);
}

export function formatINR(value: number | null | undefined): string {
  if (value == null) return "";
  return "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(value);
}

function trim(n: number) {
  return Number(n.toFixed(2)).toString();
}

export function formatNumber(n: number) {
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(n);
}

export function formatArea(value: number | null | undefined, unit: string, locale: "en" | "hi" = "en") {
  if (value == null) return null;
  return `${formatNumber(value)} ${optLabel(AREA_UNITS, unit, locale)}`;
}

/** The most meaningful single area figure for cards. */
export function primaryArea(p: Property): number | null {
  if (p.category === "plot" || p.category === "agricultural") {
    return p.plot_area ?? p.built_up_area ?? p.carpet_area ?? null;
  }
  return p.carpet_area ?? p.built_up_area ?? p.super_built_up_area ?? p.plot_area ?? null;
}

export function mainPrice(p: Property): number | null {
  return p.deal_type === "rent" ? (p.monthly_rent ?? null) : (p.price ?? null);
}

export function pricePerSqft(p: Property): number | null {
  if (p.deal_type !== "sale" || !p.price || p.area_unit !== "sqft") return null;
  const a = p.carpet_area ?? p.built_up_area ?? p.super_built_up_area ?? p.plot_area;
  return a ? Math.round(p.price / a) : null;
}

export function coverImage(p: Property): string | null {
  const imgs = p.property_images ?? [];
  const cover = imgs.find((i) => i.is_cover) ?? [...imgs].sort((a, b) => a.sort_order - b.sort_order)[0];
  return cover?.url ?? null;
}

export function sortedImages(p: Property) {
  return [...(p.property_images ?? [])].sort(
    (a, b) => Number(b.is_cover) - Number(a.is_cover) || a.sort_order - b.sort_order,
  );
}

export function localized(p: Property, locale: "en" | "hi") {
  return {
    title: (locale === "hi" && p.title_hi) || p.title,
    description: (locale === "hi" && p.description_hi) || p.description || "",
  };
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .slice(0, 70)
    .replace(/^-+|-+$/g, "");
}

export function digitsOnly(phone: string | null | undefined) {
  return (phone ?? "").replace(/\D/g, "");
}

/** wa.me needs country code; assume India (+91) for 10-digit numbers. */
export function whatsappNumber(phone: string | null | undefined) {
  const d = digitsOnly(phone);
  return d.length === 10 ? `91${d}` : d;
}

/** Short plain-text facts for sharing a listing in a message: place, price, area, configuration. */
export function shareLines(
  p: Property,
  t: { property: { priceOnRequest: string; perMonth: string; negotiable: string }; deal: Record<string, string> },
  locale: "en" | "hi" = "en",
): string[] {
  const where = [p.locality, p.city].filter(Boolean).join(", ");
  const price = mainPrice(p);
  const priceText =
    p.price_on_request || !price
      ? t.property.priceOnRequest
      : `${formatINRShort(price, locale)}${p.deal_type === "rent" ? ` ${t.property.perMonth}` : ""}${p.price_negotiable ? ` (${t.property.negotiable})` : ""}`;
  const area = primaryArea(p);
  return [
    where,
    `${t.deal[p.deal_type]}: ${priceText}`,
    [p.bhk != null ? `${p.bhk} BHK` : "", area != null ? formatArea(area, p.area_unit, locale) : ""].filter(Boolean).join(" · "),
  ].filter(Boolean);
}
