// Temporary diagnostic: can this server (Mumbai region) reach the official IGR Maharashtra rate pages?
// Fixed targets only; takes no input. To be removed once the answer is known.
export const preferredRegion = "bom1";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const TARGETS = [
  "https://easr.igrmaharashtra.gov.in/eASRCommon.aspx?hDistName=Pune",
  "https://igreval.maharashtra.gov.in/eASR2.0/eASRCommon.aspx?hDistName=Pune",
  "https://igrmaharashtra.gov.in/",
];

export async function GET() {
  const out = await Promise.all(
    TARGETS.map(async (url) => {
      const t0 = Date.now();
      try {
        const res = await fetch(url, {
          signal: AbortSignal.timeout(25000),
          headers: { "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/126 Safari/537.36", "accept-language": "en-IN,en;q=0.9" },
          redirect: "follow",
          cache: "no-store",
        });
        const text = await res.text();
        return {
          url, status: res.status, finalUrl: res.url, ms: Date.now() - t0, length: text.length,
          title: /<title>([\s\S]*?)<\/title>/i.exec(text)?.[1]?.trim() ?? null,
          selects: [...text.matchAll(/<select[^>]*name="([^"]+)"/gi)].map((m) => m[1]),
          inputs: [...text.matchAll(/<input[^>]*name="([^"]+)"/gi)].map((m) => m[1]).slice(0, 40),
          captcha: /captcha/i.test(text),
          sample: text.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").slice(0, 1500),
        };
      } catch (e) {
        return { url, error: e instanceof Error ? `${e.name}: ${e.message} ${(e as { cause?: { code?: string } }).cause?.code ?? ""}` : String(e), ms: Date.now() - t0 };
      }
    }),
  );
  return Response.json({ region: process.env.VERCEL_REGION ?? null, out });
}
