import type { Property } from "./types";
import { formatINRShort, mainPrice, primaryArea } from "./format";

/** Page title in the form people search: "<title> in <locality>, <city> – for sale". Nothing is added that the title already says. */
export function seoTitle(p: Property) {
  let out = p.title.trim();
  const has = (s?: string | null) => !!s && out.toLowerCase().includes(s.toLowerCase());
  const where = [p.locality, p.city].filter((x) => x && !has(x)).join(", ");
  if (where) out += ` in ${where}`;
  if (!/\b(sale|rent|lease)\b/i.test(out)) out += p.deal_type === "rent" ? " – for rent" : " – for sale";
  return out;
}

/** One-line summary for search results, built only from fields the listing has. */
export function seoDescription(p: Property) {
  const where = [p.locality, p.city].filter((x) => x && !p.title.toLowerCase().includes(x.toLowerCase())).join(", ");
  const area = primaryArea(p);
  const price = mainPrice(p);
  const facts = [
    p.bhk ? `${p.bhk} BHK` : null,
    area ? `${new Intl.NumberFormat("en-IN").format(area)} ${p.area_unit === "sqft" ? "sq ft" : p.area_unit}` : null,
    price && !p.price_on_request ? `${formatINRShort(price)}${p.deal_type === "rent" ? " per month" : ""}` : null,
  ].filter(Boolean).join(" · ");
  const lead = `${p.title}${where ? ` in ${where}` : ""}, for ${p.deal_type === "rent" ? "rent" : "sale"}${facts ? ` (${facts})` : ""}.`;
  const body = (p.description ?? "").replace(/\s+/g, " ").trim();
  return `${lead} ${body}`.trim().slice(0, 220);
}
