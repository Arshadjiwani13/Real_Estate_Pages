import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Property } from "@/lib/types";

const BRAVE_URL = "https://api.search.brave.com/res/v1/web/search";
export const MAX_QUERIES = 10;

/** Words that mark a post as someone asking for a property, rather than a listing. */
const ASKING = /\b(requirement|required|require|wanted|want|looking for|looking to|need(ed)?|searching|in search of|buyer|client (is )?looking|any(one)? (has|having)|dm me|ping me)\b/i;

export type LeadFind = { url: string; title: string; snippet: string; host: string; query: string; age: string | null };

/** Search terms built from the listings when the admin has not written their own. */
export function defaultQueries(props: Property[]) {
  const out = new Set<string>();
  for (const p of props.filter((x) => x.status === "available" || x.status === "under_negotiation")) {
    const where = p.locality || p.city;
    if (!where) continue;
    const want = p.deal_type === "rent" ? "on rent" : "to buy";
    const kind = p.bhk ? `${p.bhk} BHK` : p.category === "plot" ? "plot" : p.category === "commercial" ? "shop office" : "land";
    out.add(`${kind} requirement ${where}`);
    out.add(`looking for ${kind} ${want} in ${where}`);
    // The project or society name usually opens the title, before the BHK figure.
    // Only a name of two or more words before "<n> BHK" ("Shubh Gateway 3 BHK"), so descriptive titles ("Sunlit 3 BHK") are skipped.
    const project = /^(.+?)\s+\d\s*BHK/i.exec(p.title)?.[1].trim();
    if (project && project.split(/\s+/).length >= 2 && !project.toLowerCase().includes(where.toLowerCase())) out.add(`"${project}" ${kind} requirement`);
  }
  return [...out].slice(0, MAX_QUERIES);
}

export const searchConfigured = () => !!process.env.BRAVE_SEARCH_API_KEY;

/** Runs each search term on the web search service and keeps results that read like someone asking for a property. */
export async function findLeads(queries: string[], ownHost?: string): Promise<{ finds: LeadFind[]; errors: string[] }> {
  const key = process.env.BRAVE_SEARCH_API_KEY;
  if (!key) return { finds: [], errors: ["The web search key (BRAVE_SEARCH_API_KEY) is not set in Vercel."] };
  const finds = new Map<string, LeadFind>();
  const errors: string[] = [];
  for (const q of queries.slice(0, MAX_QUERIES)) {
    const url = `${BRAVE_URL}?${new URLSearchParams({ q, country: "IN", count: "20", freshness: "pm" })}`;
    try {
      const res = await fetch(url, { headers: { accept: "application/json", "X-Subscription-Token": key }, cache: "no-store", signal: AbortSignal.timeout(15000) });
      if (!res.ok) {
        errors.push(`“${q}”: search service answered ${res.status}${res.status === 401 || res.status === 403 ? " (check the key)" : res.status === 429 ? " (limit reached)" : ""}`);
        if (res.status === 401 || res.status === 403) break;
        continue;
      }
      const json = (await res.json()) as { web?: { results?: { url: string; title?: string; description?: string; age?: string; page_age?: string }[] } };
      for (const r of json.web?.results ?? []) {
        let host = "";
        try { host = new URL(r.url).hostname.replace(/^www\./, ""); } catch { continue; }
        if (ownHost && host === ownHost.replace(/^www\./, "")) continue;
        const title = strip(r.title ?? "");
        const snippet = strip(r.description ?? "");
        if (!ASKING.test(`${title} ${snippet}`)) continue;
        if (!finds.has(r.url)) finds.set(r.url, { url: r.url.slice(0, 2000), title: title.slice(0, 300), snippet: snippet.slice(0, 600), host, query: q, age: r.age ?? r.page_age ?? null });
      }
    } catch (e) {
      errors.push(`“${q}”: ${e instanceof Error ? e.message : "request failed"}`);
    }
  }
  return { finds: [...finds.values()], errors };
}

const strip = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();

/** Saves new finds; links already seen are left as they are. Returns how many were new. */
export async function saveFinds(supabase: SupabaseClient, finds: LeadFind[]) {
  if (!finds.length) return { added: 0, error: null as string | null };
  const { data, error } = await supabase.from("lead_finds").upsert(finds, { onConflict: "url", ignoreDuplicates: true }).select("id");
  return { added: data?.length ?? 0, error: error?.message ?? null };
}
