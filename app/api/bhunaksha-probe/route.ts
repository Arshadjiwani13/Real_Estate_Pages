import { createHash } from "node:crypto";

// Temporary diagnostic for the Mahabhunakasha lookup; removed after use. Reads only from the official host.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const HOST = process.env.BK_HOST_OVERRIDE ?? "https://mahabhunakasha.mahabhumi.gov.in";
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

async function get(path: string, init?: RequestInit) {
  const url = new URL(path, HOST);
  if (!/^https?:\/\/mahabhunakasha\.mahabhumi\.gov\.in$/.test(url.origin)) throw new Error("host not allowed");
  const res = await fetch(url, { ...init, headers: { "user-agent": UA, accept: "*/*", referer: `${HOST}/27/index.html`, ...(init?.headers ?? {}) }, cache: "no-store", redirect: "follow", signal: AbortSignal.timeout(20000) });
  const text = await res.text();
  return { url: res.url, status: res.status, type: res.headers.get("content-type"), size: text.length, text };
}

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  if (createHash("sha256").update(q.get("k") ?? "").digest("hex") !== "74e9d4017f03070e97ebfdf2d3a682131e622191b87b64aa6761f06a80f1a2ca") return new Response("Not found", { status: 404 });
  try {
    if (q.get("mode") === "discover") {
      const out: unknown[] = [];
      for (const page of (q.get("pages") ?? "/,/27/index.html,/27/georef.html,/bhunaksha/27/index.html").split(",")) {
        try {
          const r = await get(page);
          const scripts = [...r.text.matchAll(/<script[^>]+src=["']([^"']+)["']/gi)].map((m) => m[1]);
          const found = new Set<string>();
          for (const s of scripts.slice(0, 12)) {
            try {
              const js = await get(new URL(s, r.url).toString());
              for (const m of js.text.matchAll(/["'`]([^"'`\s]*(?:rest\/|Handler|Service|\.jsp|getPlot|Extent|Georef|WMS|wms)[^"'`\s]*)["'`]/g)) found.add(`${s} :: ${m[1].slice(0, 160)}`);
            } catch (e) { found.add(`${s} :: ERR ${String(e).slice(0, 80)}`); }
          }
          out.push({ page, status: r.status, url: r.url, size: r.size, scripts, endpoints: [...found].slice(0, 200), head: r.text.slice(0, 600) });
        } catch (e) { out.push({ page, error: String(e), cause: String((e as { cause?: unknown }).cause ?? ""), code: (e as { cause?: { code?: string } }).cause?.code }); }
      }
      return Response.json(out);
    }
    const path = q.get("path");
    if (!path) return Response.json({ error: "path?" }, { status: 400 });
    const method = q.get("method") === "POST" ? "POST" : "GET";
    const r = await get(path, method === "POST" ? { method, body: q.get("body") ?? "", headers: { "content-type": q.get("ctype") ?? "application/x-www-form-urlencoded" } } : undefined);
    return Response.json({ ...r, text: r.text.slice(0, Number(q.get("n") ?? 6000)) });
  } catch (e) {
    return Response.json({ error: String(e), cause: String((e as { cause?: unknown }).cause ?? "") }, { status: 502 });
  }
}
