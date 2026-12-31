import "server-only";

/**
 * Minimal client for the official IGR Maharashtra e-ASR page (an ASP.NET WebForms page):
 * open it, then replay the drop-down "postbacks" a browser would send.
 */
export const easrUrl = (district = "Pune") => `https://easr.igrmaharashtra.gov.in/eASRCommon.aspx?hDistName=${encodeURIComponent(district)}`;
export const EASR_URL = easrUrl();
const P = "ctl00$ContentPlaceHolder5$";
export const FIELD = { year: `${P}ddlYear`, language: `${P}ddlLanguage`, district: `${P}ddlDistrict`, taluka: `${P}ddlTaluka`, village: `${P}ddlVillage` };

const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36";

export type Option = { value: string; text: string; selected: boolean };
export type Page = { html: string; cookie: string; status: number; url: string };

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

export async function openPage(district = "Pune"): Promise<Page> {
  const url = easrUrl(district);
  const res = await fetch(url, { headers: { "user-agent": UA, "accept-language": "en-IN,en;q=0.9" }, cache: "no-store", signal: AbortSignal.timeout(20000) });
  return { html: await res.text(), cookie: mergeCookies("", res), status: res.status, url };
}

/** Change one drop-down (or press one control) and return the page the site sends back. */
export async function postback(page: Page, target: string, set: Record<string, string> = {}, argument = ""): Promise<Page> {
  const body = new URLSearchParams(hiddenFields(page.html));
  for (const name of Object.values(FIELD)) {
    if (name === FIELD.district) continue; // shown disabled on the page, so a browser never sends it
    const v = selected(page.html, name);
    if (v != null) body.set(name, v);
  }
  for (const m of page.html.matchAll(/<input[^>]*type="radio"[^>]*checked[^>]*>/gi)) {
    const name = /name="([^"]*)"/i.exec(m[0])?.[1];
    if (name) body.set(name, /value="([^"]*)"/i.exec(m[0])?.[1] ?? "on");
  }
  for (const [k, v] of Object.entries(set)) body.set(k, v);
  body.set("__EVENTTARGET", target);
  body.set("__EVENTARGUMENT", argument);
  const res = await fetch(page.url, {
    method: "POST",
    headers: { "user-agent": UA, "accept-language": "en-IN,en;q=0.9", "content-type": "application/x-www-form-urlencoded", cookie: page.cookie, origin: "https://easr.igrmaharashtra.gov.in", referer: page.url },
    body,
    cache: "no-store",
    signal: AbortSignal.timeout(25000),
  });
  return { html: await res.text(), cookie: mergeCookies(page.cookie, res), status: res.status, url: page.url };
}

export type Zone = { zone: string; description: string; land: number | null; flat: number | null; office?: number | null; shop?: number | null; unit: string };

const cellText = (s: string) => decode(s.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
const money = (s: string) => {
  const n = Number(s.replace(/[,\s]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** Rows of the sub-zone rate table on the current page (open land and residential flat columns). */
export function parseZones(html: string): Zone[] {
  // The rate table sits inside layout tables, so cut at every row start rather than pairing <tr> with </tr>.
  const rows = html
    .split(/<tr[^>]*>/i)
    .slice(1)
    .map((chunk) => [...chunk.split(/<\/tr>/i)[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => cellText(c[1])));
  const head = rows.find((r) => r.includes("खुली जमीन") && r.includes("निवासी सदनिका"));
  if (!head) return [];
  const iLand = head.indexOf("खुली जमीन");
  const iFlat = head.indexOf("निवासी सदनिका");
  const iZone = head.indexOf("उपविभाग");
  const iOffice = head.findIndex((h) => h.includes("ऑफ"));
  const iShop = head.findIndex((h) => h.includes("दुकान"));
  const iUnit = head.length - 1;
  const out: Zone[] = [];
  for (const r of rows) {
    if (r === head || r.length !== head.length) continue;
    const label = r[iZone] ?? "";
    const land = money(r[iLand] ?? "");
    const flat = money(r[iFlat] ?? "");
    if (!label || (land == null && flat == null)) continue;
    const cut = label.indexOf("-");
    out.push({ zone: cut > 0 ? label.slice(0, cut).trim() : label, description: cut > 0 ? label.slice(cut + 1).trim() : "", land, flat, office: iOffice >= 0 ? money(r[iOffice] ?? "") : null, shop: iShop >= 0 ? money(r[iShop] ?? "") : null, unit: r[iUnit] ?? "" });
  }
  return out;
}

/** Heading rows of the data tables on the page, as short text. */
const tableHeads = (html: string) =>
  html.split(/<tr[^>]*>/i).slice(1)
    .map((chunk) => [...chunk.split(/<\/tr>/i)[0].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)].map((c) => cellText(c[1])).filter(Boolean))
    .filter((r) => r.length >= 3)
    .slice(0, 2)
    .map((r) => r.join(" | ").slice(0, 300))
    .join(" // ");

const pageLinks = (html: string) =>
  [...decode(html).matchAll(/__doPostBack\('([^']+)','Page\$(\d+)'\)/g)].map((m) => ({ target: m[1], page: Number(m[2]) }));

/** All sub-zones of one village / city division, following the table's page links. */
export async function fetchVillageZones(taluka: string, village: string, district = "Pune"): Promise<{ zones: Zone[]; year: string; pages: number; seen: string }> {
  let page = await openPage(district);
  if (page.status !== 200) throw new Error(`Official site answered ${page.status}`);
  const year = selected(page.html, FIELD.year) ?? "";
  page = await postback(page, FIELD.taluka, { [FIELD.taluka]: taluka });
  page = await postback(page, FIELD.village, { [FIELD.village]: village });
  const zones = new Map<string, Zone>();
  const seenPages = new Set<number>([1]);
  const add = (html: string) => parseZones(html).forEach((z) => zones.set(`${z.zone}|${z.description}`, z));
  add(page.html);
  const seen = tableHeads(page.html);
  for (let guard = 0; guard < 60; guard++) {
    const next = pageLinks(page.html).filter((l) => !seenPages.has(l.page)).sort((a, b) => a.page - b.page)[0];
    if (!next) break;
    seenPages.add(next.page);
    page = await postback(page, next.target, {}, `Page$${next.page}`);
    add(page.html);
  }
  return { zones: [...zones.values()], year, pages: seenPages.size, seen };
}

const realOptions = (html: string, name: string) =>
  selectOptions(html, name).filter((o) => o.value && o.value !== "0" && o.value !== "-1" && !/select|निवडा|^-+/i.test(o.text));

/**
 * The places (villages / town divisions) the official page lists under one taluka of a district.
 * The district is tried under each given spelling; the taluka is found by its name on the page.
 */
export async function listTalukaPlaces(districts: string[], talukaName: RegExp) {
  let seen = "";
  // The page takes the district by name. Its own (disabled) district list shows how it spells each one,
  // so read that from the Pune page and try those spellings as well.
  const tried: string[] = [];
  let listed: string[] = [];
  try {
    const home = await openPage();
    const opts = selectOptions(home.html, FIELD.district);
    listed = opts.map((o) => o.text);
    for (const o of opts) if (talukaName.test(o.text) || talukaName.test(o.value)) districts = [o.text, o.value, ...districts];
  } catch {}
  districts = [...new Set(districts.filter(Boolean))];
  for (const district of districts) {
    tried.push(district);
    let page = await openPage(district);
    if (page.status !== 200) { seen = `the official site answered ${page.status}`; continue; }
    const talukas = realOptions(page.html, FIELD.taluka);
    const taluka = talukas.find((o) => talukaName.test(o.text));
    if (!taluka) { seen = talukas.length ? `talukas listed: ${talukas.slice(0, 20).map((o) => o.text).join(", ")}` : "no talukas were listed"; continue; }
    page = await postback(page, FIELD.taluka, { [FIELD.taluka]: taluka.value });
    const places = realOptions(page.html, FIELD.village).map((o) => ({ value: o.value, text: o.text }));
    if (!places.length) { seen = "the taluka was found but no places were listed under it"; continue; }
    return { district, taluka: taluka.value, talukaText: taluka.text, places };
  }
  throw new Error(`${seen || "not found"}; spellings tried: ${tried.join(", ")}; districts on the page: ${listed.slice(0, 45).join(", ") || "none"}`);
}
