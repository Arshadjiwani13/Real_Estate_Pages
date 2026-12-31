/**
 * Reads commercial listings (offices and shops) from web search results: title, snippet and link only.
 * Anything not clearly stated is left out rather than guessed.
 */

export type Kind = "office" | "shop";
export type Deal = "sale" | "rent";
export type AreaBasis = "carpet" | "built-up" | "super built-up";

export type Listing = {
  url: string;
  site: string;
  title: string;
  kind: Kind;
  deal: Deal;
  /** Sale: total price in ₹. Rent: monthly rent in ₹. */
  price: number;
  areaSqft: number;
  basis: AreaBasis | null;
  /** Sale: ₹ per sq ft. Rent: ₹ per sq ft per month. */
  rate: number;
  age: string | null;
  manual?: boolean;
};

export type Rejected = { url: string; reason: string };

/** Sites whose single-listing pages can be told apart from list / search pages by their address. */
const LISTING_URL: Record<string, RegExp> = {
  "99acres.com": /-spid-|\/property\/|-r\d+-spid/i,
  "magicbricks.com": /pdpid|propertyDetails|\/propertydetail/i,
  "housing.com": /\/(rent|buy|commercial)\/\d{5,}|\/page\/\d{5,}/i,
  "nobroker.in": /\/property\/[^/]*\/[0-9a-f]{20,}/i,
  "squareyards.com": /\/(sale|rent)\/[^/]*\d{5,}|\/resale\/|-\d{6,}$/i,
  "quikr.com": /W0Q|\/[a-z0-9-]+\/\d{6,}|cid_\d+.*\d{7,}/i,
  "sulekha.com": /\/[a-z0-9-]+-\d{5,}|_ad_|\/listing\//i,
  "olx.in": /\/item\//i,
  "propertywala.com": /\/[a-z0-9-]+-p\d+|\/P\d{5,}/i,
  "commonfloor.com": /\/listing\/|\/[a-z0-9-]+-\d{6,}/i,
  "indiaproperty.com": /\/[a-z0-9-]+-\d{6,}/i,
  "punecommercialproperties.com": /\/property\/|\/[a-z0-9-]+-\d{2,}/i,
  "369prop.com": /\/property\/|\/listing\//i,
};

/** Words that mark a page as a list or search page, not one property. */
const LIST_PAGE = /\b(\d[\d,+]*\+?\s*(commercial\s+)?(properties|listings|offices|shops|results))\b|\bproperties?\s+for\s+(sale|rent)\s+in\b(?!.*\b\d[\d,.]*\s*(sq|sqft|sq\.?\s*ft))/i;
/** Multi-listing or project pages: "124 available", "from ₹21,500", "Offices for rent in…", "Price, Brochure, Floor Plan". */
const MANY = /\b\d[\d,]*\s+(available|listings?|options)\b|\bfrom\s+(₹|rs\.?|inr)|\b(spaces|offices|shops|showrooms|properties)\s+(for|on)\s+(rent|sale|lease)\b|\b(brochure|floor\s*plans?|reviews|price\s*list|new\s+projects?|upcoming\s+projects?)\b/i;
/** Titles about homes or land rather than offices and shops. */
const RESIDENTIAL = /\b(flat|apartment|\d\s*bhk|villa|bungalow|row\s*house|plot|land|pg|hostel)\b/i;
/** News sites report deals (often whole buildings), not listings. */
const NEWS = /(^|\.)(hindustantimes|economictimes|indiatimes|timesofindia|moneycontrol|livemint|business-standard|thehindu|financialexpress|ndtv|indianexpress|punemirror|realty\.economictimes|news18|zeebiz)\.(com|in|co\.in)$/i;
const COWORKING = /\b(co-?working|per\s+seat|seats?\b|desk|hot\s*desk|managed\s+office\s+seat|cabin\s+for\s+\d+\s+people)\b/i;

export function siteOf(url: string) {
  try { return new URL(url).hostname.replace(/^(www\d?|m|property|homes)\./, ""); } catch { return ""; }
}

const num = (s: string) => Number(s.replace(/,/g, ""));

/** ₹ amounts: "₹ 1.25 Cr", "Rs. 85 Lac", "₹45,000", "45k", "1.2 crore". Returns rupees. */
export function readPrices(text: string): number[] {
  const out: number[] = [];
  const re = /(?:₹|rs\.?|inr)\s*([\d,]+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|lac|l|k|thousand)?\b|\b([\d,]+(?:\.\d+)?)\s*(crores?|cr|lakhs?|lacs?|lac|k)\b/gi;
  for (const m of text.matchAll(re)) {
    const v = num(m[1] ?? m[3]);
    const unit = (m[2] ?? m[4] ?? "").toLowerCase();
    if (!Number.isFinite(v) || v <= 0) continue;
    const mult = /^cr/.test(unit) ? 1e7 : /^(lakh|lac|l$)/.test(unit) ? 1e5 : /^(k|thousand)/.test(unit) ? 1e3 : 1;
    if (mult === 1 && !m[1]) continue; // a bare number without ₹ or a unit is not a price
    out.push(Math.round(v * mult));
  }
  return out;
}

/** Areas: "1,200 sq ft", "1200 sqft", "110 sq.m", "250 sq yd". Returns sq ft, with the basis when stated just before it. */
export function readArea(text: string): { sqft: number; basis: AreaBasis | null } | null {
  const re = /(super\s*built[\s-]*up|built[\s-]*up|carpet)?\s*(?:area)?\s*:?\s*([\d,]+(?:\.\d+)?)\s*(sq\.?\s*ft\.?|sqft|square\s+feet|sq\.?\s*feet|ft²|sq\.?\s*m(?:eter|etre)?s?\.?|sqm|m²|square\s+met(?:er|re)s?|sq\.?\s*yd\.?|sq\.?\s*yards?|square\s+yards?)/gi;
  for (const m of text.matchAll(re)) {
    const v = num(m[2]);
    if (!Number.isFinite(v) || v <= 0) continue;
    const unit = m[3].toLowerCase();
    const sqft = /m/.test(unit.replace(/sq\.?\s*ft|sqft|feet|ft²/g, "")) && !/yd|yard/.test(unit) ? v * 10.7639 : /yd|yard/.test(unit) ? v * 9 : v;
    const b = (m[1] ?? "").toLowerCase().replace(/\s+/g, " ");
    const basis: AreaBasis | null = /super/.test(b) ? "super built-up" : /built/.test(b) ? "built-up" : /carpet/.test(b) ? "carpet" : null;
    if (sqft >= 50 && sqft <= 500000) return { sqft: Math.round(sqft), basis };
  }
  return null;
}

export function readKind(text: string): Kind | null {
  const office = /\b(office|commercial\s+space|it\s+space|business\s+centre|business\s+center)\b/i.test(text);
  const shop = /\b(shop|showroom|retail|store|outlet)\b/i.test(text);
  if (office && !shop) return "office";
  if (shop && !office) return "shop";
  if (shop && office) return /\b(shop|showroom)\b/i.test(text.slice(0, 60)) ? "shop" : "office";
  return null;
}

export function readDeal(text: string): Deal | null {
  const rent = /\b(for\s+rent|on\s+rent|for\s+lease|on\s+lease|rental|per\s+month|\/\s*month|p\.?m\.?\b|monthly\s+rent|to\s+let)\b/i.test(text);
  const sale = /\b(for\s+sale|resale|sell|selling|buy)\b/i.test(text);
  if (rent && !sale) return "rent";
  if (sale && !rent) return "sale";
  return null;
}

/** Sensible bounds for Pune commercial rates, used to drop misreads (not to judge outliers). */
const BOUNDS = { sale: [1500, 100000], rent: [15, 1000] } as const;

export function parseResult(r: { url: string; title: string; snippet: string; age?: string | null }): { listing?: Listing; rejected?: Rejected } {
  const site = siteOf(r.url);
  const text = `${r.title} — ${r.snippet}`;
  const reject = (reason: string) => ({ rejected: { url: r.url, reason } });
  if (!site) return reject("bad link");
  if (NEWS.test(site)) return reject("news article");
  const pattern = Object.entries(LISTING_URL).find(([host]) => site === host || site.endsWith(`.${host}`))?.[1];
  if (pattern && !pattern.test(r.url)) return reject("list or search page");
  if (LIST_PAGE.test(r.title) || MANY.test(r.title)) return reject("list or search page");
  if (RESIDENTIAL.test(r.title) && !readKind(r.title)) return reject("not an office or shop");
  if (COWORKING.test(text)) return reject("co-working / per seat");
  const kind = readKind(text);
  if (!kind) return reject("not an office or shop");
  const deal = readDeal(text);
  if (!deal) return reject("sale or rent not stated");
  const area = readArea(text);
  if (!area) return reject("no area");
  const prices = readPrices(text);
  if (!prices.length) return reject("no price");
  // Prefer the price that gives a plausible rate for the deal type.
  const [lo, hi] = BOUNDS[deal];
  const price = prices.find((p) => p / area.sqft >= lo && p / area.sqft <= hi);
  if (!price) return reject("price and area do not fit together");
  return {
    listing: { url: r.url, site, title: r.title.slice(0, 200), kind, deal, price, areaSqft: area.sqft, basis: area.basis, rate: Math.round((price / area.sqft) * 100) / 100, age: r.age ?? null },
  };
}
