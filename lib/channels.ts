/** Channels a listing link can be shared on. The key goes into the link as ?src=<key>. */
export const CHANNELS = [
  { key: "whatsapp", label: "WhatsApp" },
  { key: "broker-group", label: "Broker group" },
  { key: "facebook", label: "Facebook" },
  { key: "instagram", label: "Instagram" },
  { key: "linkedin", label: "LinkedIn" },
  { key: "99acres", label: "99acres" },
  { key: "magicbricks", label: "MagicBricks" },
  { key: "housing", label: "Housing.com" },
  { key: "nobroker", label: "NoBroker" },
  { key: "notice", label: "Notice / QR" },
  { key: "reply", label: "Comment reply" },
  { key: "message", label: "Private message" },
] as const;

export type ChannelKey = (typeof CHANNELS)[number]["key"];

export const SOURCE_RE = /^[a-z0-9][a-z0-9.:-]{0,59}$/;

/** "facebook" → "Facebook"; "ref:www.google.com" → "google.com (visited from)"; unknown tags as they are. */
export function sourceLabel(source: string | null | undefined) {
  if (!source) return "Direct / unknown";
  const ch = CHANNELS.find((c) => c.key === source);
  if (ch) return ch.label;
  if (source.startsWith("ref:")) return `${source.slice(4).replace(/^www\./, "")} (visited from)`;
  return source;
}

export const trackedLink = (base: string, slug: string, src: string) => `${base}/properties/${slug}?src=${encodeURIComponent(src)}`;
