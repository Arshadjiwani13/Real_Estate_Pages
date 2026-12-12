import "server-only";

/**
 * Minimal client for the official IGR Maharashtra e-ASR page (an ASP.NET WebForms page):
 * open it, then replay the drop-down "postbacks" a browser would send.
 */
export const EASR_URL = "https://easr.igrmaharashtra.gov.in/eASRCommon.aspx?hDistName=Pune";
const P = "ctl00$ContentPlaceHolder5$";
export const FIELD = { year: `${P}ddlYear`, language: `${P}ddlLanguage`, district: `${P}ddlDistrict`, taluka: `${P}ddlTaluka`, village: `${P}ddlVillage` };

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

export type Option = { value: string; text: string; selected: boolean };
export type Page = { html: string; cookie: string; status: number };

const decode = (s: string) =>
  s.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

export function hiddenFields(html: string) {
  const out: Record<string, string> = {};
  for (const m of html.matchAll(/<input[^>]*type="hidden"[^>]*>/gi)) {
    const name = /name="([^"]*)"/i.exec(m[0])?.[1];
    if (name) out[name] = decode(/value="([^"]*)"/i.exec(m[0])?.[1] ?? "");
  }
  return out;
}

export function selectOptions(html: string, name: string): Option[] {
  const esc = name.replace(/[$]/g, "\\$");
  const block = new RegExp(`<select[^>]*name="${esc}"[^>]*>([\\s\\S]*?)</select>`, "i").exec(html)?.[1] ?? "";
  return [...block.matchAll(/<option([^>]*)>([\s\S]*?)<\/option>/gi)].map((m) => ({
    value: decode(/value="([^"]*)"/i.exec(m[1])?.[1] ?? ""),
    text: decode(m[2]).trim(),
    selected: /selected/i.test(m[1]),
  }));
}

const selected = (html: string, name: string) => selectOptions(html, name).find((o) => o.selected)?.value;

function mergeCookies(prev: string, res: Response) {
  const jar = new Map(prev.split("; ").filter(Boolean).map((c) => [c.split("=")[0], c] as const));
  for (const c of res.headers.getSetCookie()) {
    const pair = c.split(";")[0];
    jar.set(pair.split("=")[0], pair);
  }
  return [...jar.values()].join("; ");
}

export async function openPage(): Promise<Page> {
  const res = await fetch(EASR_URL, { headers: { "user-agent": UA, "accept-language": "en-IN,en;q=0.9" }, cache: "no-store", signal: AbortSignal.timeout(20000) });
  return { html: await res.text(), cookie: mergeCookies("", res), status: res.status };
}

/** Change one drop-down (or press one control) and return the page the site sends back. */
export async function postback(page: Page, target: string, set: Record<string, string> = {}): Promise<Page> {
  const body = new URLSearchParams(hiddenFields(page.html));
  for (const name of Object.values(FIELD)) {
    const v = selected(page.html, name);
    if (v != null) body.set(name, v);
  }
  for (const [k, v] of Object.entries(set)) body.set(k, v);
  body.set("__EVENTTARGET", target);
  body.set("__EVENTARGUMENT", "");
  const res = await fetch(EASR_URL, {
    method: "POST",
    headers: { "user-agent": UA, "accept-language": "en-IN,en;q=0.9", "content-type": "application/x-www-form-urlencoded", cookie: page.cookie, origin: "https://easr.igrmaharashtra.gov.in", referer: EASR_URL },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  });
  return { html: await res.text(), cookie: mergeCookies(page.cookie, res), status: res.status };
}
