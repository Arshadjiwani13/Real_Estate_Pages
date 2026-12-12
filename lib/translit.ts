/** Marathi (Devanagari) place names → English spelling, for names read from the official rates page. */

const KNOWN: Record<string, string> = {
  "यवतमाळ": "Yavatmal", "उमरसरा": "Umarsara", "पिंपळगाव": "Pimpalgaon", "वडगाव": "Wadgaon", "वाघापुर": "Waghapur", "वाघापूर": "Waghapur",
  "लोहारा": "Lohara", "मोहा": "Moha", "भोसा": "Bhosa", "डोळंबा": "Dolamba", "बुद्रुक": "Budruk", "खुर्द": "Khurd", "रोड": "Road", "नगर": "Nagar", "बाजार": "Bazar",
};

const CONS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n", च: "ch", छ: "chh", ज: "j", झ: "jh", ञ: "n", ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n",
  त: "t", थ: "th", द: "d", ध: "dh", न: "n", प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", व: "w", श: "sh", ष: "sh",
  स: "s", ह: "h", ळ: "l", ऱ: "r",
};
const VOWEL: Record<string, string> = { अ: "a", आ: "a", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ru", ए: "e", ऐ: "ai", ओ: "o", औ: "au", ऍ: "e", ऑ: "o" };
const MATRA: Record<string, string> = { "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ru", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॅ": "e", "ॉ": "o" };
const VIRAMA = "्";
const DIGIT = "०१२३४५६७८९";

export const hasDevanagari = (s: string) => /[ऀ-ॿ]/.test(s);

const ENDINGS: [string, string][] = [["गाव", "gaon"], ["पूर", "pur"], ["पुर", "pur"], ["वाडी", "wadi"], ["खेडा", "kheda"], ["खेड", "khed"], ["नगर", "nagar"]];

function word(w: string): string {
  if (KNOWN[w]) return KNOWN[w];
  // Common village endings: spell the stem on its own so its last unwritten "a" is dropped (बोरगाव → Borgaon).
  for (const [mr, en] of ENDINGS) if (w.length > mr.length + 1 && w.endsWith(mr)) return word(w.slice(0, -mr.length)) + en;
  const ch = [...w];
  let out = "";
  for (let i = 0; i < ch.length; i++) {
    const c = ch[i], next = ch[i + 1];
    if (CONS[c]) {
      out += CONS[c];
      const last = i === ch.length - 1 || !/[ऀ-ॿ]/.test(next ?? "");
      // The unwritten "a" after a consonant is kept inside a word and dropped at its end.
      if (!(next && (MATRA[next] || next === VIRAMA)) && !last && next !== "ं") out += "a";
      else if (next === "ं") out += "a";
    } else if (VOWEL[c]) out += VOWEL[c];
    else if (MATRA[c]) out += MATRA[c];
    else if (c === "ं" || c === "ँ") out += /[पफबभम]/.test(next ?? "") ? "m" : "n";
    else if (c === "ः") out += "h";
    else if (DIGIT.includes(c)) out += DIGIT.indexOf(c);
    else if (c === VIRAMA || c === "़") continue;
    else out += c;
  }
  return out ? out[0].toUpperCase() + out.slice(1) : out;
}

/**
 * "(9) मौजा - वडगाव (यवतमाळ नगर परिषद- अ वर्ग)" → "Wadgaon";
 * "मौजा : (1) यवतमाळ, (2) उमरसरा, (3) पिंपळगाव (…)" → "Yavatmal, Umarsara, Pimpalgaon".
 * Automatic spelling is approximate; the admin can correct it.
 */
export function englishPlaceName(text: string) {
  if (!hasDevanagari(text)) return text.trim();
  const cleaned = text
    .replace(/\([^()]*(नगर\s*परिषद|नगरपरिषद|नगर\s*पंचायत|महानगरपालिका|वर्ग)[^()]*\)/g, " ")
    .replace(/मौजा|मौजे/g, " ")
    .replace(/\(\s*[\d०-९]+\s*\)/g, ",")
    .replace(/[:\-–]/g, " ");
  const names = cleaned.split(",").map((part) => part.trim().split(/\s+/).filter(Boolean).map((w) => (hasDevanagari(w) ? word(w) : w)).join(" ")).filter(Boolean);
  return names.join(", ") || text.trim();
}
