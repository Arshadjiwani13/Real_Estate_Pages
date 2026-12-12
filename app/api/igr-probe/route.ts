// Temporary, key-protected exploration of the official e-ASR page format (fixed host only). To be removed.
import { createHash } from "node:crypto";
import { FIELD, fetchVillageZones, openPage, postback, selectOptions } from "@/lib/igr/client";

export const dynamic = "force-dynamic";
export const maxDuration = 60;
const KEY_SHA256 = "4eaaa1c5794bc8b75fcdd41095fb83f60630018d2394c24db3a640559caa7e65";

export async function GET(req: Request) {
  const key = req.headers.get("x-probe-key") ?? "";
  if (createHash("sha256").update(key).digest("hex") !== KEY_SHA256) return new Response("Not found", { status: 404 });
  const q = new URL(req.url).searchParams;
  const clean = (v: string | null) => (v && /^[\w .()\-\u0900-\u097F]{1,60}$/.test(v) ? v : null);
  const [lang, year, taluka, village, extra, extraVal] = ["lang", "year", "taluka", "village", "target", "value"].map((k) => clean(q.get(k)));
  try {
    if (q.get("zones") && taluka && village) return Response.json(await fetchVillageZones(taluka, village));
    let page = await openPage();
    const trail: string[] = [`open ${page.status}`];
    if (lang) { page = await postback(page, FIELD.language, { [FIELD.language]: lang }); trail.push(`lang ${page.status}`); }
    if (year) { page = await postback(page, FIELD.year, { [FIELD.year]: year }); trail.push(`year ${page.status}`); }
    if (taluka) { page = await postback(page, FIELD.taluka, { [FIELD.taluka]: taluka }); trail.push(`taluka ${page.status}`); }
    if (village) { page = await postback(page, FIELD.village, { [FIELD.village]: village }); trail.push(`village ${page.status}`); }
    if (extra) { page = await postback(page, extra.replace(/\./g, "$"), extraVal ? { [extra.replace(/\./g, "$")]: extraVal } : {}); trail.push(`extra ${page.status}`); }
    const html = page.html;
    return Response.json({
      region: process.env.VERCEL_REGION ?? null,
      trail,
      length: html.length,
      selects: Object.fromEntries(Object.entries(FIELD).map(([k, name]) => [k, selectOptions(html, name)])),
      controls: [...html.matchAll(/<(?:input|select|a)[^>]*(?:name|id)="([^"]*ContentPlaceHolder5[^"]*)"[^>]*>/gi)].map((m) => m[0].slice(0, 260)),
      body: html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<input[^>]*type="hidden"[^>]*>/gi, "").replace(/\s+/g, " ").slice(Number(q.get("from") ?? 0), Number(q.get("from") ?? 0) + 45000),
    });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? `${e.name}: ${e.message}` : String(e) }, { status: 502 });
  }
}
