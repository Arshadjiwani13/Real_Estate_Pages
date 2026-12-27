import "server-only";
import { cache } from "react";
import { isDemoMode } from "./env";
import { createClient } from "./supabase/server";
import { demoEnquiries, demoProperties, demoRates, demoSettings } from "./demo-data";
import { mainPrice } from "./format";
import type { LandDoc, LeadFind, Enquiry, MarketRate, Property, PropertyFilters, PropertyPrivate, SiteSettings } from "./types";

const PROPERTY_SELECT = "*, property_images(*)";

// ───────── Public (only published listings, regardless of who is logged in) ─────────

/** Every published row the current visitor may read (the database hides link-only rows from the public). */
const fetchPublished = cache(async (): Promise<Property[]> => {
  if (isDemoMode) return demoProperties.filter((p) => p.is_published);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select(PROPERTY_SELECT)
    .eq("is_published", true)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) {
    console.error("getPublishedProperties", error.message);
    return [];
  }
  return (data ?? []) as Property[];
});

/** Sold / rented listings drop off the site after the number of days set in Site settings. */
function isExpired(p: Property, days: number) {
  if (!days || days <= 0) return false;
  if (p.status !== "sold" && p.status !== "rented") return false;
  if (!p.status_changed_at) return false;
  return Date.now() - new Date(p.status_changed_at).getTime() > days * 86_400_000;
}

async function closedDays() {
  return (await getSettings()).hide_closed_after_days ?? 30;
}

/** Listings for lists, search, home page and sitemap: published, not link-only, not expired. */
export const getPublishedProperties = cache(async (): Promise<Property[]> => {
  const [all, days] = await Promise.all([fetchPublished(), closedDays()]);
  return all.filter((p) => !p.is_unlisted && !isExpired(p, days));
});

export async function searchProperties(f: PropertyFilters): Promise<Property[]> {
  let list = await getPublishedProperties();
  if (f.category) list = list.filter((p) => p.category === f.category);
  if (f.deal) list = list.filter((p) => p.deal_type === f.deal);
  if (f.city) list = list.filter((p) => p.city?.toLowerCase() === f.city!.toLowerCase());
  if (f.bhk) list = list.filter((p) => (f.bhk! >= 5 ? (p.bhk ?? 0) >= 5 : p.bhk === f.bhk));
  if (f.q) {
    const q = f.q.toLowerCase();
    list = list.filter((p) =>
      [p.title, p.title_hi, p.locality, p.city, p.sub_type, p.pincode]
        .filter(Boolean)
        .some((s) => s!.toLowerCase().includes(q)),
    );
  }
  if (f.minPrice != null) list = list.filter((p) => (mainPrice(p) ?? Infinity) >= f.minPrice!);
  if (f.maxPrice != null) list = list.filter((p) => (mainPrice(p) ?? -Infinity) <= f.maxPrice!);

  const sold = (p: Property) => (p.status === "sold" || p.status === "rented" ? 1 : 0);
  return [...list].sort((a, b) => {
    if (sold(a) !== sold(b)) return sold(a) - sold(b);
    if (f.sort === "price_asc") return (mainPrice(a) ?? Infinity) - (mainPrice(b) ?? Infinity);
    if (f.sort === "price_desc") return (mainPrice(b) ?? -Infinity) - (mainPrice(a) ?? -Infinity);
    if (f.sort === "newest") return b.created_at.localeCompare(a.created_at);
    return a.display_order - b.display_order || b.created_at.localeCompare(a.created_at);
  });
}

export async function getFeaturedProperties(limit = 6) {
  const all = await getPublishedProperties();
  const featured = all.filter((p) => p.is_featured && p.status !== "sold" && p.status !== "rented");
  const rest = all.filter((p) => !p.is_featured && p.status === "available");
  // Available listings first; sold / rented ones only fill remaining slots (shown with a ribbon).
  const picked = [...featured, ...rest];
  const others = all.filter((p) => !picked.includes(p));
  return [...picked, ...others].slice(0, limit);
}

/** One listing by its link. Also finds link-only listings, which never appear in lists. */
export const getPublishedBySlug = cache(async (slug: string): Promise<Property | null> => {
  const [all, days] = await Promise.all([fetchPublished(), closedDays()]);
  let p = all.find((x) => x.slug === slug) ?? null;
  if (!p && !isDemoMode) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_listing_by_slug", { p_slug: slug });
    if (!error && data) p = data as Property;
  }
  return p && !isExpired(p, days) ? p : null;
});

export async function getCities() {
  const all = await getPublishedProperties();
  return [...new Set(all.map((p) => p.city).filter(Boolean) as string[])].sort();
}

export const getSettings = cache(async (): Promise<SiteSettings> => {
  if (isDemoMode) return demoSettings;
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return (data as SiteSettings) ?? demoSettings;
});

/** Ready Reckoner rates for the home-page panel. Returns [] if the table has not been created yet. */
export const getVisibleRates = cache(async (): Promise<MarketRate[]> => {
  if (isDemoMode) return demoRates;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("market_rates")
    .select("*")
    .eq("is_visible", true)
    .order("display_order", { ascending: true })
    .order("locality", { ascending: true });
  if (error) return [];
  return (data ?? []) as MarketRate[];
});

// ───────── Admin (RLS restricts these to the admin user) ─────────

export async function getCurrentUser() {
  if (isDemoMode) return { email: "demo@admin" };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user ? { email: data.user.email ?? "" } : null;
}

export async function adminListProperties(): Promise<Property[]> {
  if (isDemoMode) return demoProperties;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select(PROPERTY_SELECT)
    .order("display_order", { ascending: true })
    .order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as Property[];
}

export async function adminGetProperty(id: string): Promise<{ property: Property; priv: PropertyPrivate | null } | null> {
  if (isDemoMode) {
    const property = demoProperties.find((p) => p.id === id);
    return property ? { property, priv: null } : null;
  }
  const supabase = await createClient();
  const { data } = await supabase.from("properties").select(PROPERTY_SELECT).eq("id", id).maybeSingle();
  if (!data) return null;
  const { data: priv } = await supabase.from("property_private").select("*").eq("property_id", id).maybeSingle();
  return { property: data as Property, priv: (priv as PropertyPrivate) ?? null };
}

export async function adminListEnquiries(): Promise<Enquiry[]> {
  if (isDemoMode) return demoEnquiries;
  const supabase = await createClient();
  const { data, error } = await supabase.from("enquiries").select("*").order("created_at", { ascending: false }).limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []) as Enquiry[];
}

/** Posts found by the lead monitor. `missing` is true when migration 0004 has not been run yet. */
export async function adminListLeads(): Promise<{ leads: LeadFind[]; missing: boolean }> {
  if (isDemoMode) return { leads: [], missing: false };
  const supabase = await createClient();
  const { data, error } = await supabase.from("lead_finds").select("*").order("found_at", { ascending: false }).limit(300);
  if (error) return { leads: [], missing: true };
  return { leads: (data ?? []) as LeadFind[], missing: false };
}

/** `missing` is true when migration 0002 has not been run yet. */
export async function adminListRates(): Promise<{ rates: MarketRate[]; missing: boolean }> {
  if (isDemoMode) return { rates: demoRates, missing: false };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("market_rates")
    .select("*")
    .order("display_order", { ascending: true })
    .order("locality", { ascending: true });
  if (error) return { rates: [], missing: true };
  return { rates: (data ?? []) as MarketRate[], missing: false };
}

/** Land records of one property for the admin. `missing` is true when migration 0005 has not been run yet. */
export async function adminListDocs(propertyId: string): Promise<{ docs: LandDoc[]; missing: boolean }> {
  if (isDemoMode) return { docs: [], missing: false };
  const supabase = await createClient();
  const { data, error } = await supabase.from("property_documents").select("*").eq("property_id", propertyId).order("sort_order");
  if (error) return { docs: [], missing: true };
  return { docs: (data ?? []) as LandDoc[], missing: false };
}

/** Shared land records of a private-link listing. The database returns nothing for public or hidden listings. */
export async function getSharedDocs(propertyId: string): Promise<Pick<LandDoc, "id" | "kind" | "label" | "mime">[]> {
  if (isDemoMode) return [];
  const supabase = await createClient();
  const { data, error } = await supabase.from("property_documents").select("id, kind, label, mime").eq("property_id", propertyId).eq("share", true).order("sort_order");
  if (error) return [];
  return data ?? [];
}
