import { createHash } from "node:crypto";
import { searchCommercial } from "@/lib/commercial/search";
import { groupStats } from "@/lib/commercial/stats";

// Temporary check that the web search key works on the live site; removed after use. Stores nothing.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (createHash("sha256").update(q.get("k") ?? "").digest("hex") !== "dd9658e78c06cbb529b2b01ed3ccc8553dcd85acd85fbc8d82b99bad849d18c2") return new Response("Not found", { status: 404 });
  const locality = q.get("l") ?? "Baner";
  const r = await searchCommercial(locality);
  const group = (kind: string, deal: string) => {
    const g = groupStats(r.listings.filter((l) => l.kind === kind && l.deal === deal));
    return { n: g.n, confidence: g.confidence, median: g.median, lowest: g.lowest, highest: g.highest, outliers: g.outliers, sample: g.points.slice(0, 3).map((p) => ({ site: p.site, title: p.title, area: p.areaSqft, price: p.price, rate: p.rate })) };
  };
  return Response.json({
    keySet: !!process.env.BRAVE_SEARCH_API_KEY,
    searched: r.searched,
    results: r.results,
    usable: r.listings.length,
    errors: r.errors,
    rejected: r.rejected,
    groups: { officeSale: group("office", "sale"), officeRent: group("office", "rent"), shopSale: group("shop", "sale"), shopRent: group("shop", "rent") },
  });
}
