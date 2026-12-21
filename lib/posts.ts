import type { Property } from "./types";
import { formatArea, formatINRShort, mainPrice, primaryArea } from "./format";
import { trackedLink, type ChannelKey } from "./channels";
import { FURNISHING, optLabel } from "./options";

const CAT: Record<Property["category"], string> = { residential: "home", commercial: "commercial space", plot: "plot", agricultural: "agricultural land" };

/** The facts a post can use, from fields the listing has. Nothing is invented. */
function facts(p: Property) {
  const where = [p.locality, p.city].filter(Boolean).join(", ");
  // Places the title does not already name, so the text never says "Viman Nagar in Viman Nagar".
  const whereExtra = [p.locality, p.city].filter((x) => x && !p.title.toLowerCase().includes(x.toLowerCase())).join(", ");
  const price = mainPrice(p);
  const area = primaryArea(p);
  const deal = p.deal_type === "rent" ? "for rent" : "for sale";
  return {
    where,
    whereExtra,
    deal,
    kind: p.bhk ? `${p.bhk} BHK` : CAT[p.category],
    price: p.price_on_request || !price ? "Price on request" : `${formatINRShort(price)}${p.deal_type === "rent" ? " per month" : ""}${p.price_negotiable ? " (negotiable)" : ""}`,
    area: area != null ? formatArea(area, p.area_unit) : null,
    floor: p.floor_no != null ? `Floor ${p.floor_no === 0 ? "G" : p.floor_no}${p.total_floors ? ` of ${p.total_floors}` : ""}` : null,
    furnishing: p.furnishing ? optLabel(FURNISHING, p.furnishing, "en") : null,
    facing: p.facing ? `${p.facing.replace(/[-_]/g, " ").replace(/^\w/, (c) => c.toUpperCase())} facing` : null,
    amenities: (p.amenities ?? []).slice(0, 6).map((a) => a.replace(/[-_]/g, " ")),
    summary: (p.description ?? "").replace(/\s+/g, " ").trim(),
  };
}

const tag = (s: string) => "#" + s.replace(/[^A-Za-z0-9]/g, "");

export type Post = { channel: ChannelKey; title: string; hint: string; text: string; link: string | null };

/** Ready-to-paste text for each channel, each with its own tracked link where the channel allows links. */
export function buildPosts(p: Property, base: string, brand: string): Post[] {
  const f = facts(p);
  const link = (c: ChannelKey) => trackedLink(base, p.slug, c);
  const bullets = [f.kind, f.area, f.floor, f.furnishing, f.facing].filter(Boolean) as string[];
  const short = f.summary.length > 280 ? `${f.summary.slice(0, 277).replace(/\s+\S*$/, "")}…` : f.summary;

  return [
    {
      channel: "whatsapp",
      title: "WhatsApp (status or chat)",
      hint: "Short message for a chat or your status.",
      link: link("whatsapp"),
      text: [`*${p.title}*`, `${f.where ? `📍 ${f.where}\n` : ""}💰 ${f.price}`, bullets.length ? bullets.join(" · ") : null, `Photos and details: ${link("whatsapp")}`].filter(Boolean).join("\n"),
    },
    {
      channel: "broker-group",
      title: "Broker WhatsApp group",
      hint: "For broker groups. Brokers can share the page or the one-page sheet with their clients.",
      link: link("broker-group"),
      text: [
        `*Available ${f.deal}: ${p.title}*`,
        f.where ? `Location: ${f.where}` : null,
        `Price: ${f.price}`,
        bullets.length ? `Details: ${bullets.join(", ")}` : null,
        `Photos, details and one-page sheet: ${link("broker-group")}`,
        "Brokers welcome. Site visits by appointment.",
      ].filter(Boolean).join("\n"),
    },
    {
      channel: "facebook",
      title: "Facebook (page, profile or group)",
      hint: "Post it yourself in groups whose rules allow property posts.",
      link: link("facebook"),
      text: [
        `🏠 ${p.title} – ${f.deal}${f.whereExtra ? ` in ${f.whereExtra}` : ""}`,
        "",
        `💰 ${f.price}`,
        ...bullets.map((b) => `✔ ${b}`),
        f.amenities.length ? `✔ ${f.amenities.join(", ")}` : null,
        short ? `\n${short}` : null,
        "",
        `Photos and full details: ${link("facebook")}`,
        `Enquire on the page or message ${brand}. Site visits by appointment.`,
      ].filter((x) => x !== null).join("\n"),
    },
    {
      channel: "instagram",
      title: "Instagram caption",
      hint: "Instagram does not make links in captions clickable: put the link in your bio or a story link sticker.",
      link: link("instagram"),
      text: [
        `${p.title}${f.where ? ` · ${f.where}` : ""}`,
        `${f.price}${bullets.length ? ` · ${bullets.slice(0, 3).join(" · ")}` : ""}`,
        "",
        "Details and enquiries: link in bio.",
        "",
        [tag(f.where.split(",")[0] || "Pune"), tag(p.city || "Pune") + "RealEstate", p.bhk ? `#${p.bhk}BHK` : null, p.deal_type === "rent" ? "#FlatForRent" : "#PropertyForSale", "#RealEstateIndia"].filter(Boolean).join(" "),
      ].join("\n"),
    },
    {
      channel: "linkedin",
      title: "LinkedIn",
      hint: "Useful for reaching working professionals relocating to the area.",
      link: link("linkedin"),
      text: [`${p.title} is available ${f.deal}${f.whereExtra ? ` in ${f.whereExtra}` : ""}.`, "", `${f.price}${bullets.length ? ` · ${bullets.join(" · ")}` : ""}`, short ? `\n${short}` : null, "", `Details and photos: ${link("linkedin")}`].filter((x) => x !== null).join("\n"),
    },
    {
      channel: "99acres",
      title: "Property portal description (99acres, MagicBricks, Housing.com, NoBroker)",
      hint: "Portals usually remove links and phone numbers from descriptions, so this text has none. Leads from a portal reach you through the portal.",
      link: null,
      text: [
        `${p.title}${f.whereExtra ? `, ${f.whereExtra}` : ""}, available ${f.deal}.`,
        bullets.length ? `${bullets.join(", ")}.` : null,
        f.amenities.length ? `Amenities: ${f.amenities.join(", ")}.` : null,
        f.summary || null,
        "Site visits by appointment.",
      ].filter(Boolean).join(" "),
    },
    {
      channel: "notice",
      title: "Notice board / printed note",
      hint: "For a society notice board or a printed note. Print the link as a QR code using any free QR generator.",
      link: link("notice"),
      text: [`${p.title.toUpperCase()} – ${f.deal.toUpperCase()}`, f.where, f.price, bullets.join(" · "), `Details: ${link("notice")}`].filter(Boolean).join("\n"),
    },
  ];
}

/** Text for answering someone who has publicly asked for a property like this one. */
export function buildReplies(p: Property, base: string, brand: string) {
  const f = facts(p);
  return {
    reply: `Hi, we have ${p.title}${f.whereExtra ? ` in ${f.whereExtra}` : ""} available ${f.deal} at ${f.price}. Photos and details: ${trackedLink(base, p.slug, "reply")}`,
    message: [
      "Hello,",
      `I saw your post looking for a property${f.where ? ` in ${f.where.split(",")[0]}` : ""}. We have ${p.title} available ${f.deal}: ${[f.price, ...[f.kind, f.area].filter(Boolean)].join(", ")}.`,
      `Photos and details: ${trackedLink(base, p.slug, "message")}`,
      `If it is not what you need, no problem, and sorry for the message. – ${brand}`,
    ].join("\n"),
  };
}
