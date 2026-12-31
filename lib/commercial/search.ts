import "server-only";
import { parseResult, type Listing } from "./parse";

const BRAVE_URL = "https://api.search.brave.com/res/v1/web/search";

/** Search terms for one locality: offices and shops, for sale and for rent, worded the way listings are titled. */
export function commercialQueries(locality: string) {
  const at = `${locality} Pune`;
  return [
    { q: `office space for rent in ${at} sq ft`, offset: 0 },
    { q: `office space for rent in ${at} sq ft`, offset: 1 },
    { q: `office for sale in ${at} sq ft price`, offset: 0 },
    { q: `office for sale in ${at} sq ft price`, offset: 1 },
    { q: `shop for rent in ${at} sq ft`, offset: 0 },
    { q: `shop for rent in ${at} sq ft`, offset: 1 },
    { q: `shop for sale in ${at} sq ft price`, offset: 0 },
    { q: `shop for sale in ${at} sq ft price`, offset: 1 },
  ];
}

export type SearchOutcome = { listings: Listing[]; rejected: Record<string, number>; results: number; searched: number; errors: string[] };

const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();
const pause = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Runs the searches and reads listings from the results in memory. Nothing is stored: the search service's
 * free plan allows showing results, not keeping them.
 */
export async function searchCommercial(locality: string): Promise<SearchOutcome> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  const out: SearchOutcome = { listings: [], rejected: {}, results: 0, searched: 0, errors: [] };
  if (!key) {
    out.errors.push("The web search key (BRAVE_SEARCH_API_KEY) is not set in Vercel.");
    return out;
  }
  const seen = new Set<string>();
  for (const { q, offset } of commercialQueries(locality)) {
    if (out.searched) await pause(1100); // free plan: 1 request per second
    out.searched++;
    try {
      const url = `${BRAVE_URL}?${new URLSearchParams({ q, country: "IN", count: "20", offset: String(offset), freshness: "py", extra_snippets: "true" })}`;
      const res = await fetch(url, { headers: { accept: "application/json", "X-Subscription-Token": key }, cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!res.ok) {
        out.errors.push(`“${q}”: search service answered ${res.status}${res.status === 429 ? " (limit reached)" : res.status === 401 || res.status === 403 ? " (check the key)" : ""}`);
        if (res.status === 401 || res.status === 403) break;
        continue;
      }
      const json = (await res.json()) as { web?: { results?: { url: string; title?: string; description?: string; extra_snippets?: string[]; age?: string; page_age?: string }[] } };
      for (const r of json.web?.results ?? []) {
        if (seen.has(r.url)) continue;
        seen.add(r.url);
        out.results++;
        const snippet = strip([r.description ?? "", ...(r.extra_snippets ?? [])].join(" "));
        const title = strip(r.title ?? "");
        // The locality must be named in the title or the link, so listings from other areas
        // (often mentioned in a snippet as "near Baner") do not creep in.
        const word = locality.split(/[\s(]/)[0];
        if (!new RegExp(word, "i").test(title) && !new RegExp(word.replace(/\s+/g, "-"), "i").test(r.url)) {
          out.rejected["other locality"] = (out.rejected["other locality"] ?? 0) + 1;
          continue;
        }
        const p = parseResult({ url: r.url, title, snippet, age: r.age ?? r.page_age ?? null });
        if (p.listing) out.listings.push(p.listing);
        else if (p.rejected) out.rejected[p.rejected.reason] = (out.rejected[p.rejected.reason] ?? 0) + 1;
      }
    } catch (e) {
      out.errors.push(`“${q}”: ${e instanceof Error ? e.message : "request failed"}`);
    }
  }
  return out;
}
