import type { Category } from "./types";

type Opt = { value: string; en: string; hi: string };

export const SUB_TYPES: Record<Category, Opt[]> = {
  residential: [
    { value: "apartment", en: "Apartment / Flat", hi: "अपार्टमेंट / फ्लैट" },
    { value: "row_house", en: "Row house", hi: "रो हाउस" },
    { value: "bungalow", en: "Bungalow / Villa", hi: "बंगला / विला" },
    { value: "independent_house", en: "Independent house", hi: "स्वतंत्र मकान" },
    { value: "penthouse", en: "Penthouse", hi: "पेंटहाउस" },
    { value: "studio", en: "Studio", hi: "स्टूडियो" },
  ],
  commercial: [
    { value: "shop", en: "Shop / Showroom", hi: "दुकान / शोरूम" },
    { value: "office", en: "Office space", hi: "ऑफिस स्पेस" },
    { value: "warehouse", en: "Warehouse / Godown", hi: "गोदाम" },
    { value: "industrial", en: "Industrial shed", hi: "औद्योगिक शेड" },
    { value: "commercial_building", en: "Commercial building", hi: "व्यावसायिक भवन" },
  ],
  plot: [
    { value: "na_plot", en: "NA plot", hi: "NA प्लॉट" },
    { value: "residential_plot", en: "Residential plot", hi: "आवासीय प्लॉट" },
    { value: "commercial_plot", en: "Commercial plot", hi: "व्यावसायिक प्लॉट" },
    { value: "industrial_plot", en: "Industrial plot", hi: "औद्योगिक प्लॉट" },
  ],
  agricultural: [
    { value: "farm_land", en: "Farm land", hi: "खेती की ज़मीन" },
    { value: "orchard", en: "Orchard", hi: "बाग़" },
    { value: "farmhouse", en: "Farmhouse", hi: "फार्महाउस" },
  ],
};

export const AREA_UNITS: Opt[] = [
  { value: "sqft", en: "sq ft", hi: "वर्ग फुट" },
  { value: "sqm", en: "sq m", hi: "वर्ग मीटर" },
  { value: "acre", en: "acre", hi: "एकड़" },
  { value: "guntha", en: "guntha", hi: "गुंठा" },
  { value: "hectare", en: "hectare", hi: "हेक्टेयर" },
];

export const FACING: Opt[] = [
  { value: "east", en: "East", hi: "पूर्व" },
  { value: "west", en: "West", hi: "पश्चिम" },
  { value: "north", en: "North", hi: "उत्तर" },
  { value: "south", en: "South", hi: "दक्षिण" },
  { value: "north_east", en: "North-East", hi: "उत्तर-पूर्व" },
  { value: "north_west", en: "North-West", hi: "उत्तर-पश्चिम" },
  { value: "south_east", en: "South-East", hi: "दक्षिण-पूर्व" },
  { value: "south_west", en: "South-West", hi: "दक्षिण-पश्चिम" },
];

export const FURNISHING: Opt[] = [
  { value: "unfurnished", en: "Unfurnished", hi: "अनफर्निश्ड" },
  { value: "semi", en: "Semi-furnished", hi: "सेमी-फर्निश्ड" },
  { value: "fully", en: "Fully furnished", hi: "पूरी तरह फर्निश्ड" },
];

export const POSSESSION: Opt[] = [
  { value: "ready", en: "Ready to move", hi: "तुरंत रहने योग्य" },
  { value: "under_construction", en: "Under construction", hi: "निर्माणाधीन" },
];

export const OWNERSHIP: Opt[] = [
  { value: "freehold", en: "Freehold", hi: "फ्रीहोल्ड" },
  { value: "leasehold", en: "Leasehold", hi: "लीज़होल्ड" },
  { value: "cooperative", en: "Co-operative society", hi: "सहकारी सोसायटी" },
  { value: "power_of_attorney", en: "Power of attorney", hi: "पावर ऑफ अटॉर्नी" },
];

export const ZONING: Opt[] = [
  { value: "na_residential", en: "NA – Residential", hi: "NA – आवासीय" },
  { value: "na_commercial", en: "NA – Commercial", hi: "NA – व्यावसायिक" },
  { value: "r_zone", en: "R-zone", hi: "R-ज़ोन" },
  { value: "agricultural", en: "Agricultural", hi: "कृषि" },
  { value: "industrial", en: "Industrial", hi: "औद्योगिक" },
];

export const WATER_SOURCE: Opt[] = [
  { value: "borewell", en: "Borewell", hi: "बोरवेल" },
  { value: "well", en: "Well", hi: "कुआँ" },
  { value: "canal", en: "Canal", hi: "नहर" },
  { value: "river", en: "River / stream", hi: "नदी / नाला" },
  { value: "municipal", en: "Municipal supply", hi: "नगरपालिका जलापूर्ति" },
  { value: "none", en: "None", hi: "कोई नहीं" },
];

export const AMENITIES: Opt[] = [
  { value: "lift", en: "Lift", hi: "लिफ्ट" },
  { value: "security", en: "24×7 security", hi: "24×7 सुरक्षा" },
  { value: "cctv", en: "CCTV", hi: "CCTV" },
  { value: "power_backup", en: "Power backup", hi: "पावर बैकअप" },
  { value: "gym", en: "Gym", hi: "जिम" },
  { value: "pool", en: "Swimming pool", hi: "स्विमिंग पूल" },
  { value: "clubhouse", en: "Clubhouse", hi: "क्लबहाउस" },
  { value: "garden", en: "Garden", hi: "बगीचा" },
  { value: "play_area", en: "Children's play area", hi: "बच्चों का खेल क्षेत्र" },
  { value: "gas_pipeline", en: "Piped gas", hi: "पाइप्ड गैस" },
  { value: "water_storage", en: "Water storage", hi: "जल भंडारण" },
  { value: "rainwater", en: "Rainwater harvesting", hi: "वर्षा जल संचयन" },
  { value: "visitor_parking", en: "Visitor parking", hi: "विज़िटर पार्किंग" },
  { value: "intercom", en: "Intercom", hi: "इंटरकॉम" },
  { value: "fire_safety", en: "Fire safety", hi: "अग्नि सुरक्षा" },
  { value: "solar", en: "Solar panels", hi: "सोलर पैनल" },
  { value: "ev_charging", en: "EV charging", hi: "EV चार्जिंग" },
  { value: "pantry", en: "Pantry", hi: "पैंट्री" },
  { value: "conference_room", en: "Conference room", hi: "कॉन्फ्रेंस रूम" },
  { value: "loading_bay", en: "Loading bay", hi: "लोडिंग बे" },
];

export function optLabel(list: Opt[], value: string | null | undefined, locale: "en" | "hi") {
  if (!value) return null;
  const o = list.find((x) => x.value === value);
  return o ? o[locale] : value;
}

export function subTypeLabel(category: Category, value: string | null | undefined, locale: "en" | "hi") {
  return optLabel(SUB_TYPES[category] ?? [], value, locale);
}

export const CATEGORIES: Category[] = ["residential", "commercial", "plot", "agricultural"];
