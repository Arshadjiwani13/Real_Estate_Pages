"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isDemoMode, MEDIA_BUCKET, SITE_URL } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { draftSchema, publishGaps } from "@/lib/validation";
import { slugify } from "@/lib/format";
import type { EnquiryStatus, Landmark, ListingStatus, MarketRate, Property } from "@/lib/types";
import { fetchVillageZones, listTalukaPlaces } from "@/lib/igr/client";
import { IGR_LOCALITIES } from "@/lib/igr/localities";
import { summarise, summaryNote, yearLabel } from "@/lib/igr/summary";
import { englishPlaceName, hasDevanagari } from "@/lib/translit";
import { defaultQueries, findLeads, MAX_QUERIES, type LeadFind as LeadFindResult } from "@/lib/leads/search";
import { parseCoords } from "@/lib/geo";
import { searchCommercial } from "@/lib/commercial/search";
import { siteOf, type Listing } from "@/lib/commercial/parse";
import { groupStats, type GroupStats } from "@/lib/commercial/stats";

export type ActionResult = { ok?: boolean; error?: string; id?: string; message?: string };

const NEEDS_0003 = "One-time setup needed: run supabase/migrations/0003_rates_linkonly_broker.sql in the Supabase SQL Editor.";
const missingColumn = (m: string) => /column|schema cache|does not exist/i.test(m);

const DEMO_ERR: ActionResult = { error: "Demo mode: connect Supabase to save changes." };

function refresh() {
  revalidatePath("/", "layout");
}

// ───────── Auth ─────────

export async function login(_: ActionResult | undefined, fd: FormData): Promise<ActionResult> {
  if (isDemoMode) redirect("/admin");
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Enter email and password." };
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: "Invalid email or password." };
  const { data: ok } = await supabase.rpc("is_admin");
  if (!ok) {
    await supabase.auth.signOut();
    return { error: "This account is not an administrator." };
  }
  redirect("/admin");
}

export async function logout() {
  if (!isDemoMode) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  redirect("/admin/login");
}

// ───────── Property form parsing ─────────

const s = (fd: FormData, k: string) => {
  const v = fd.get(k);
  if (v == null) return null;
  const t = String(v).trim();
  return t === "" ? null : t;
};
const n = (fd: FormData, k: string) => {
  const v = s(fd, k);
  if (v == null) return null;
  const num = Number(v.replace(/,/g, ""));
  return Number.isFinite(num) ? num : null;
};
const i = (fd: FormData, k: string) => {
  const v = n(fd, k);
  return v == null ? null : Math.round(v);
};
const b = (fd: FormData, k: string) => fd.get(k) === "on" || fd.get(k) === "true";
const tri = (fd: FormData, k: string) => {
  const v = s(fd, k);
  return v === "yes" ? true : v === "no" ? false : null;
};

function parseLandmarks(fd: FormData): Landmark[] {
  const names = fd.getAll("landmark_name").map(String);
  const dists = fd.getAll("landmark_distance").map(String);
  return names
    .map((name, idx) => ({ name: name.trim(), distance: (dists[idx] ?? "").trim() || undefined }))
    .filter((l) => l.name)
    .slice(0, 12);
}

function parseProperty(fd: FormData) {
  return {
    title: s(fd, "title") ?? "",
    title_hi: s(fd, "title_hi"),
    category: s(fd, "category"),
    deal_type: s(fd, "deal_type"),
    sub_type: s(fd, "sub_type"),
    description: s(fd, "description"),
    description_hi: s(fd, "description_hi"),
    status: (s(fd, "status") ?? "available") as ListingStatus,

    price: n(fd, "price"),
    monthly_rent: n(fd, "monthly_rent"),
    security_deposit: n(fd, "security_deposit"),
    maintenance: n(fd, "maintenance"),
    price_negotiable: b(fd, "price_negotiable"),
    price_on_request: b(fd, "price_on_request"),

    carpet_area: n(fd, "carpet_area"),
    built_up_area: n(fd, "built_up_area"),
    super_built_up_area: n(fd, "super_built_up_area"),
    plot_area: n(fd, "plot_area"),
    area_unit: s(fd, "area_unit") ?? "sqft",

    bhk: i(fd, "bhk"),
    bathrooms: i(fd, "bathrooms"),
    balconies: i(fd, "balconies"),
    floor_no: i(fd, "floor_no"),
    total_floors: i(fd, "total_floors"),
    facing: s(fd, "facing"),
    furnishing: s(fd, "furnishing"),
    covered_parking: i(fd, "covered_parking"),
    open_parking: i(fd, "open_parking"),
    property_age: s(fd, "property_age"),
    possession: s(fd, "possession"),
    available_from: s(fd, "available_from"),
    amenities: fd.getAll("amenities").map(String).slice(0, 40),
    washrooms: i(fd, "washrooms"),
    frontage_ft: n(fd, "frontage_ft"),

    zoning: s(fd, "zoning"),
    road_width_ft: n(fd, "road_width_ft"),
    boundary_wall: tri(fd, "boundary_wall"),
    corner_plot: tri(fd, "corner_plot"),
    water_source: s(fd, "water_source"),
    electricity: tri(fd, "electricity"),
    soil_notes: s(fd, "soil_notes"),

    ownership: s(fd, "ownership"),
    rera_no: s(fd, "rera_no"),
    oc_cc_status: s(fd, "oc_cc_status"),
    clear_title: tri(fd, "clear_title"),

    city: s(fd, "city"),
    locality: s(fd, "locality"),
    address: s(fd, "address"),
    pincode: s(fd, "pincode"),
    latitude: n(fd, "latitude"),
    longitude: n(fd, "longitude"),
    show_exact_location: b(fd, "show_exact_location"),
    landmarks: parseLandmarks(fd),

    video_url: s(fd, "video_url"),
  };
}

type Supa = Awaited<ReturnType<typeof createClient>>;

async function uniqueSlug(supabase: Supa, title: string, city: string | null, ignoreId?: string) {
  const base = slugify([title, city].filter(Boolean).join(" ")) || "property";
  let slug = base;
  for (let k = 2; k < 50; k++) {
    let q = supabase.from("properties").select("id").eq("slug", slug);
    if (ignoreId) q = q.neq("id", ignoreId);
    const { data } = await q.maybeSingle();
    if (!data) return slug;
    slug = `${base}-${k}`;
  }
  return `${base}-${Date.now()}`;
}

export async function saveProperty(_: ActionResult | undefined, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;

  const id = s(fd, "id");
  const data = parseProperty(fd);
  const check = draftSchema.safeParse(data);
  if (!check.success) return { error: check.error.issues.map((x) => x.message).join(", ") };

  // Keep only the price fields relevant to the deal type
  if (data.deal_type === "sale") {
    data.monthly_rent = null;
    data.security_deposit = null;
  } else {
    data.price = null;
  }

  const priv = { survey_no: s(fd, "survey_no"), private_notes: s(fd, "private_notes") };
  const supabase = await createClient();

  if (id) {
    // If the listing is live, it must still meet the publish minimums.
    const { data: current } = await supabase
      .from("properties")
      .select("is_published, property_images(id)")
      .eq("id", id)
      .single();
    if (current?.is_published) {
      const gaps = publishGaps(data as never, current.property_images?.length ?? 0);
      if (gaps.length)
        return { error: `This listing is live, so it still needs: ${gaps.join(", ")}. Hide it first to save without these.` };
    }
    const { error } = await supabase.from("properties").update(data).eq("id", id);
    if (error) return { error: error.message };
    const { error: privErr } = await supabase.from("property_private").upsert({ property_id: id, ...priv });
    if (privErr) return { error: privErr.message };
    refresh();
    return { ok: true, id };
  }

  const slug = await uniqueSlug(supabase, data.title, data.city);
  const { data: created, error } = await supabase
    .from("properties")
    .insert({ ...data, slug, is_published: false })
    .select("id")
    .single();
  if (error || !created) return { error: error?.message ?? "Could not create property." };
  if (priv.survey_no || priv.private_notes) {
    await supabase.from("property_private").insert({ property_id: created.id, ...priv });
  }
  refresh();
  redirect(`/admin/properties/${created.id}?created=1`);
}

// ───────── Quick toggles ─────────

export async function setPublished(id: string, publish: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  if (publish) {
    const { data: p } = await supabase.from("properties").select("*, property_images(id)").eq("id", id).single();
    if (!p) return { error: "Property not found." };
    const gaps = publishGaps(p, p.property_images?.length ?? 0);
    if (gaps.length) return { error: `Add before publishing: ${gaps.join(", ")}.` };
  }
  const { error } = await supabase.from("properties").update({ is_published: publish }).eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function setFeatured(id: string, featured: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase.from("properties").update({ is_featured: featured }).eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

/** Link-only: the listing stays reachable by its link but leaves every list, the sitemap and the public API. */
export async function setUnlisted(id: string, unlisted: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const patch: { is_unlisted: boolean; slug?: string } = { is_unlisted: unlisted };
  if (unlisted) {
    // Give the link an unguessable ending the first time, so nobody can find it from the old public link.
    const { data: p } = await supabase.from("properties").select("slug").eq("id", id).single();
    if (!p) return { error: "Property not found." };
    if (!/-x[a-z0-9]{7}$/.test(p.slug)) patch.slug = `${p.slug}-x${crypto.randomUUID().replace(/-/g, "").slice(0, 7)}`;
  }
  const { error } = await supabase.from("properties").update(patch).eq("id", id);
  if (error) return { error: missingColumn(error.message) ? NEEDS_0003 : error.message };
  refresh();
  return { ok: true };
}

export type Visibility = "hidden" | "private" | "public";

/**
 * One choice instead of two switches:
 *  hidden  – nobody but the admin can open it
 *  private – not on the website at all, but opens for anyone holding its link
 *  public  – shown on the website
 */
export async function setVisibility(id: string, mode: Visibility): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { data: p } = await supabase.from("properties").select("*, property_images(id)").eq("id", id).single();
  if (!p) return { error: "Property not found." };
  if (mode === "hidden") {
    const { error } = await supabase.from("properties").update({ is_published: false }).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const gaps = publishGaps(p, p.property_images?.length ?? 0);
    if (gaps.length) return { error: `Add first: ${gaps.join(", ")}.` };
    const patch: { is_published: boolean; is_unlisted: boolean; slug?: string } = { is_published: true, is_unlisted: mode === "private" };
    // An unguessable ending, added once, so the private link cannot be worked out from the title.
    if (mode === "private" && !/-x[a-z0-9]{7}$/.test(p.slug)) patch.slug = `${p.slug}-x${crypto.randomUUID().replace(/-/g, "").slice(0, 7)}`;
    let { error } = await supabase.from("properties").update(patch).eq("id", id);
    if (error && missingColumn(error.message)) {
      if (mode === "private") return { error: NEEDS_0003 };
      ({ error } = await supabase.from("properties").update({ is_published: true }).eq("id", id));
    }
    if (error) return { error: error.message };
  }
  refresh();
  return { ok: true };
}

export async function setStatus(id: string, status: ListingStatus): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase.from("properties").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function setDisplayOrder(id: string, order: number): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase
    .from("properties")
    .update({ display_order: Math.round(order) })
    .eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteProperty(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  // Remove every stored file for this listing (photos, floor plan, brochure live under "<id>/")
  const { data: listed } = await supabase.storage.from(MEDIA_BUCKET).list(id, { limit: 1000 });
  const files = (listed ?? []).map((f) => `${id}/${f.name}`);
  if (files.length) await supabase.storage.from(MEDIA_BUCKET).remove(files);
  const { error } = await supabase.from("properties").delete().eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function duplicateProperty(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { data: p } = await supabase.from("properties").select("*").eq("id", id).single();
  if (!p) return { error: "Property not found." };
  // Photos and documents are not copied: each listing owns its own files.
  const copy = { ...p } as Record<string, unknown>;
  for (const k of ["id", "slug", "created_at", "updated_at", "floor_plan_url", "brochure_url"]) delete copy[k];
  const title = `${p.title} (copy)`;
  const slug = await uniqueSlug(supabase, title, p.city);
  const { data: created, error } = await supabase
    .from("properties")
    .insert({ ...copy, title, slug, is_published: false, is_featured: false })
    .select("id")
    .single();
  if (error || !created) return { error: error?.message ?? "Could not duplicate." };
  refresh();
  return { ok: true, id: created.id };
}

// ───────── Images (files are uploaded from the browser straight to Storage) ─────────

export async function addImages(propertyId: string, items: { url: string; path: string }[]): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("property_images")
    .select("sort_order, is_cover")
    .eq("property_id", propertyId);
  const start = Math.max(-1, ...(existing ?? []).map((x) => x.sort_order)) + 1;
  const hasCover = (existing ?? []).some((x) => x.is_cover);
  const rows = items.map((it, k) => ({
    property_id: propertyId,
    url: it.url,
    storage_path: it.path,
    sort_order: start + k,
    is_cover: !hasCover && k === 0,
  }));
  const { error } = await supabase.from("property_images").insert(rows);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteImage(imageId: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { data: img } = await supabase.from("property_images").select("*").eq("id", imageId).single();
  if (!img) return { error: "Image not found." };
  const { data: prop } = await supabase
    .from("properties")
    .select("is_published, property_images(id)")
    .eq("id", img.property_id)
    .single();
  if (prop?.is_published && (prop.property_images?.length ?? 0) <= 1) {
    return { error: "A live listing needs at least one photo. Hide the listing first, or add another photo." };
  }
  if (img.storage_path) await supabase.storage.from(MEDIA_BUCKET).remove([img.storage_path]);
  await supabase.from("property_images").delete().eq("id", imageId);
  if (img.is_cover) {
    const { data: next } = await supabase
      .from("property_images")
      .select("id")
      .eq("property_id", img.property_id)
      .order("sort_order")
      .limit(1)
      .maybeSingle();
    if (next) await supabase.from("property_images").update({ is_cover: true }).eq("id", next.id);
  }
  refresh();
  return { ok: true };
}

export async function setCover(propertyId: string, imageId: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  await supabase.from("property_images").update({ is_cover: false }).eq("property_id", propertyId);
  const { error } = await supabase.from("property_images").update({ is_cover: true }).eq("id", imageId);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function reorderImages(propertyId: string, orderedIds: string[]): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  await Promise.all(
    orderedIds.map((imgId, idx) =>
      supabase.from("property_images").update({ sort_order: idx }).eq("id", imgId).eq("property_id", propertyId),
    ),
  );
  refresh();
  return { ok: true };
}

/** Save the URL of an uploaded floor plan / brochure, or clear it (also deleting the stored file). */
export async function setDocument(
  propertyId: string,
  field: "floor_plan_url" | "brochure_url",
  upload: { url: string; path: string } | null,
): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { data: current } = await supabase.from("properties").select(field).eq("id", propertyId).single();
  const oldUrl = (current as Record<string, string | null> | null)?.[field];
  const marker = `/${MEDIA_BUCKET}/`;
  if (oldUrl && oldUrl.includes(marker)) {
    await supabase.storage.from(MEDIA_BUCKET).remove([decodeURIComponent(oldUrl.split(marker)[1])]);
  }
  const { error } = await supabase
    .from("properties")
    .update({ [field]: upload?.url ?? null })
    .eq("id", propertyId);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

// ───────── Enquiries ─────────

export async function setEnquiryStatus(id: string, status: EnquiryStatus): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase.from("enquiries").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function deleteEnquiry(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase.from("enquiries").delete().eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

// ───────── Settings ─────────

export async function saveSettings(_: ActionResult | undefined, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const brand = s(fd, "brand_name");
  if (!brand) return { error: "Brand name is required." };
  const supabase = await createClient();
  const base = {
    brand_name: brand,
    tagline: s(fd, "tagline"),
    tagline_hi: s(fd, "tagline_hi"),
    phone: s(fd, "phone"),
    whatsapp: s(fd, "whatsapp"),
    email: s(fd, "email"),
    office_address: s(fd, "office_address"),
    about: s(fd, "about"),
    about_hi: s(fd, "about_hi"),
    updated_at: new Date().toISOString(),
  };
  const days = Math.max(0, Math.min(3650, i(fd, "hide_closed_after_days") ?? 30));
  let { error } = await supabase.from("site_settings").update({ ...base, hide_closed_after_days: days }).eq("id", 1);
  let message: string | undefined;
  if (error && missingColumn(error.message)) {
    ({ error } = await supabase.from("site_settings").update(base).eq("id", 1));
    message = "Saved, except the sold / rented setting. " + NEEDS_0003;
  }
  if (error) return { error: error.message };
  refresh();
  return { ok: true, message };
}

export async function saveRate(_: ActionResult | undefined, fd: FormData): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const row = {
    city: s(fd, "city"),
    locality: s(fd, "locality"),
    flat_rate_sqft: n(fd, "flat_rate_sqft"),
    land_rate_sqft: n(fd, "land_rate_sqft"),
    rate_year: s(fd, "rate_year"),
    zone_ref: s(fd, "zone_ref"),
    display_order: i(fd, "display_order") ?? 0,
    is_visible: b(fd, "is_visible"),
    updated_at: new Date().toISOString(),
  };
  if (!row.city || !row.locality || !row.rate_year) return { error: "City, locality and rate year are required." };
  if (row.flat_rate_sqft == null && row.land_rate_sqft == null) return { error: "Enter a flat rate, a land rate, or both." };
  const supabase = await createClient();
  const id = s(fd, "id");
  const { error } = id
    ? await supabase.from("market_rates").update(row).eq("id", id)
    : await supabase.from("market_rates").insert(row);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteRate(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase.from("market_rates").delete().eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

const SQFT_PER_SQM = 10.7639;

export type RateImportRow = { locality: string; flat: number | null; land: number | null; zone?: string | null };

/** Bulk load: updates localities that already exist for the city, adds the rest. */
export async function importRates(input: { city: string; rate_year: string; unit: "sqm" | "sqft"; rows: RateImportRow[] }): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const city = input.city.trim();
  const rate_year = input.rate_year.trim();
  if (!city || !rate_year) return { error: "City and rate year are required." };
  const conv = (v: number | null) => {
    if (v == null || !Number.isFinite(v) || v < 0) return null;
    return Math.round(input.unit === "sqm" ? v / SQFT_PER_SQM : v);
  };
  const seen = new Map<string, { locality: string; flat_rate_sqft: number | null; land_rate_sqft: number | null; zone_ref: string | null }>();
  for (const r of input.rows.slice(0, 500)) {
    const locality = String(r.locality ?? "").trim().slice(0, 80);
    const flat = conv(r.flat);
    const land = conv(r.land);
    if (!locality || (flat == null && land == null)) continue;
    seen.set(locality.toLowerCase(), { locality, flat_rate_sqft: flat, land_rate_sqft: land, zone_ref: r.zone ? String(r.zone).trim().slice(0, 60) : null });
  }
  if (!seen.size) return { error: "No usable rows. Each row needs a locality and at least one rate." };

  const supabase = await createClient();
  const { data: existing, error: readErr } = await supabase.from("market_rates").select("id, locality").ilike("city", city);
  if (readErr) return { error: missingColumn(readErr.message) ? NEEDS_0003 : readErr.message };
  const byName = new Map((existing ?? []).map((e) => [String(e.locality).toLowerCase(), e.id as string]));

  let added = 0;
  let updated = 0;
  const now = new Date().toISOString();
  const inserts = [];
  for (const [key, row] of seen) {
    const id = byName.get(key);
    if (id) {
      const { error } = await supabase.from("market_rates").update({ ...row, rate_year, updated_at: now }).eq("id", id);
      if (error) return { error: `${row.locality}: ${error.message}` };
      updated++;
    } else {
      inserts.push({ ...row, city, rate_year, is_visible: true, display_order: 0, updated_at: now });
    }
  }
  if (inserts.length) {
    const { error } = await supabase.from("market_rates").insert(inserts);
    if (error) return { error: error.message };
    added = inserts.length;
  }
  refresh();
  return { ok: true, message: `${added} added, ${updated} updated.` };
}

export async function setAllRatesVisible(visible: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase.from("market_rates").update({ is_visible: visible }).not("id", "is", null);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export type OfficialRateResult = ActionResult & { flat?: number | null; land?: number | null; zones?: number; year?: string };

/** Reads one place's sub-zone rates from the official page and stores their median for that locality. */
async function saveOfficialRate(o: { district: string; taluka: string; village: string; match?: string; city: string; locality: string }): Promise<OfficialRateResult> {
  let summary, year: string, seen = "";
  try {
    const res = await fetchVillageZones(o.taluka, o.village, o.district);
    seen = res.seen;
    summary = summarise(res.zones, o.match);
    year = yearLabel(res.year);
  } catch (e) {
    return { error: `Official site did not answer (${e instanceof Error ? e.message : "error"}). Try again.` };
  }
  if (!summary.zones || (summary.flat_rate_sqft == null && summary.land_rate_sqft == null)) {
    return { error: `No per-square-metre zone rates on the official page for this place (villages are usually rated per hectare). Table shown: ${seen || "none"}` };
  }
  const row = {
    flat_rate_sqft: summary.flat_rate_sqft,
    land_rate_sqft: summary.land_rate_sqft,
    rate_year: year,
    zone_ref: summaryNote(summary),
    updated_at: new Date().toISOString(),
  };
  const commercial = { office_rate_sqft: summary.office_rate_sqft, shop_rate_sqft: summary.shop_rate_sqft };
  const supabase = await createClient();
  const { data: existing, error: readErr } = await supabase.from("market_rates").select("id").ilike("city", o.city).ilike("locality", o.locality).limit(1);
  if (readErr) return { error: missingColumn(readErr.message) ? NEEDS_0003 : readErr.message };
  const write = (r: Record<string, unknown>) =>
    existing?.length
      ? supabase.from("market_rates").update(r).eq("id", existing[0].id)
      : supabase.from("market_rates").insert({ ...r, city: o.city, locality: o.locality, is_visible: true, display_order: 0 });
  let { error } = await write({ ...row, ...commercial });
  // Before migration 0006 the office / shop columns do not exist: save the rest.
  if (error && /office_rate_sqft|shop_rate_sqft|schema cache/i.test(error.message)) ({ error } = await write(row));
  if (error) return { error: error.message };
  refresh();
  return { ok: true, flat: summary.flat_rate_sqft, land: summary.land_rate_sqft, zones: summary.zones, year };
}

/** One of the listed Pune / Pimpri-Chinchwad localities. Called once per locality so each request stays short. */
export async function fetchOfficialRate(name: string): Promise<OfficialRateResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const loc = IGR_LOCALITIES.find((l) => l.name === name);
  if (!loc) return { error: "Unknown locality." };
  return saveOfficialRate({ district: "Pune", taluka: loc.taluka, village: loc.village, match: loc.match, city: "Pune", locality: loc.name });
}

const YAVATMAL_SPELLINGS = ["Yavatmal", "Yawatmal", "Yeotmal", "Yavatmaal", "YAVATMAL", "यवतमाळ"];
const YAVATMAL_NAME = /यवतमाळ|यवतमाल|yavatm|yawatm|yeotm|yevatm/i;

export type OfficialPlaces = ActionResult & { district?: string; taluka?: string; places?: { value: string; text: string }[] };

/** The places the official page lists under Yavatmal taluka, for the admin to choose from. */
export async function listYavatmalPlaces(): Promise<OfficialPlaces> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  try {
    const res = await listTalukaPlaces(YAVATMAL_SPELLINGS, YAVATMAL_NAME);
    return { ok: true, district: res.district, taluka: res.taluka, places: res.places };
  } catch (e) {
    return { error: `Could not read the Yavatmal list from the official page (${e instanceof Error ? e.message : "error"}).` };
  }
}

/** One place under Yavatmal taluka, saved under the name the admin gave it. */
export async function fetchYavatmalRate(district: string, taluka: string, village: string, name: string): Promise<OfficialRateResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const locality = name.trim().slice(0, 80);
  if (!(YAVATMAL_SPELLINGS.includes(district) || (district.length <= 40 && YAVATMAL_NAME.test(district))) || !/^[\w-]{1,12}$/.test(taluka) || !/^[\w-]{1,12}$/.test(village) || !locality) return { error: "Invalid place." };
  return saveOfficialRate({ district, taluka, village, city: "Yavatmal", locality });
}

/** Rewrites locality names saved in Marathi script into English spelling. Names can still be edited by hand afterwards. */
export async function englishRateNames(): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { data, error } = await supabase.from("market_rates").select("id, city, locality");
  if (error) return { error: error.message };
  const taken = new Set((data ?? []).map((r) => `${r.city}|${r.locality}`.toLowerCase()));
  let changed = 0, skipped = 0;
  for (const r of data ?? []) {
    if (!hasDevanagari(r.locality)) continue;
    const name = englishPlaceName(r.locality).slice(0, 80);
    const key = `${r.city}|${name}`.toLowerCase();
    if (!name || hasDevanagari(name) || taken.has(key)) { skipped++; continue; }
    const { error: e } = await supabase.from("market_rates").update({ locality: name }).eq("id", r.id);
    if (e) return { error: e.message };
    taken.add(key);
    changed++;
  }
  refresh();
  return { ok: true, message: `${changed} name${changed === 1 ? "" : "s"} converted${skipped ? `, ${skipped} left as is` : ""}.` };
}

const ZONE_PREFIX = "Official zone";

/**
 * Saves every official zone of one Yavatmal place as its own row (instead of one median for the place).
 * Rows are recognised on later runs by the zone key kept in zone_ref, so names edited by hand survive a re-fetch.
 */
export async function fetchYavatmalZones(district: string, taluka: string, village: string, place: string): Promise<OfficialRateResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const placeName = place.trim().slice(0, 60);
  if (!(YAVATMAL_SPELLINGS.includes(district) || (district.length <= 40 && YAVATMAL_NAME.test(district))) || !/^[\w-]{1,12}$/.test(taluka) || !/^[\w-]{1,12}$/.test(village) || !placeName) return { error: "Invalid place." };
  let zones, year: string, seen = "";
  try {
    const res = await fetchVillageZones(taluka, village, district);
    zones = res.zones.filter((z) => z.unit.includes("मीटर") && (z.flat != null || z.land != null));
    year = yearLabel(res.year);
    seen = res.seen;
  } catch (e) {
    return { error: `Official site did not answer (${e instanceof Error ? e.message : "error"}). Try again.` };
  }
  if (!zones.length) return { error: `No per-square-metre zone rates on the official page for this place. Table shown: ${seen || "none"}` };

  const supabase = await createClient();
  const marker = `${ZONE_PREFIX} ${village}/`;
  const { data: existing, error: readErr } = await supabase.from("market_rates").select("id, locality, zone_ref, is_visible").ilike("city", "Yavatmal").like("zone_ref", `${marker}%`);
  if (readErr) return { error: missingColumn(readErr.message) ? NEEDS_0003 : readErr.message };
  const keyOf = (ref: string) => ref.split(" · ")[0];
  const kept = new Map((existing ?? []).map((r) => [keyOf(r.zone_ref ?? ""), r]));

  const sqft = (v: number | null) => (v == null ? null : Math.round(v / 10.7639));
  const used = new Set<string>();
  const now = new Date().toISOString();
  const rows = zones.map((z, i) => {
    let key = `${marker}${z.zone || i + 1}`;
    for (let n = 2; used.has(key); n++) key = `${marker}${z.zone || i + 1}#${n}`;
    used.add(key);
    const prev = kept.get(key);
    const english = englishPlaceName(z.description).replace(/\s+/g, " ").trim();
    const label = `${z.zone ? `${englishPlaceName(z.zone)} · ` : ""}${english || placeName}`;
    return {
      city: "Yavatmal",
      locality: prev?.locality ?? (label.length > 80 ? `${label.slice(0, 77)}…` : label),
      flat_rate_sqft: sqft(z.flat),
      land_rate_sqft: sqft(z.land),
      rate_year: year,
      zone_ref: `${key} · ${placeName} · ${z.description}`.slice(0, 500),
      is_visible: prev?.is_visible ?? true,
      display_order: 0,
      updated_at: now,
    };
  });
  if (existing?.length) {
    const { error } = await supabase.from("market_rates").delete().in("id", existing.map((r) => r.id));
    if (error) return { error: error.message };
  }
  const { error } = await supabase.from("market_rates").insert(rows);
  if (error) return { error: error.message };
  refresh();
  return { ok: true, zones: rows.length, year };
}

// ───────── Lead monitor ─────────

const NEEDS_0004 = "Run the 0004 database update first (Supabase → SQL Editor, file supabase/migrations/0004_leads.sql).";

export type LeadStatus = "new" | "reviewed" | "replied" | "ignored";

/** Runs the lead search now with the admin's own session. Same search as the daily job. */
/** Runs the lead search and returns the posts found. They are shown, not stored: only posts the admin keeps are saved. */
export async function searchLeadsNow(): Promise<ActionResult & { finds?: LeadFindResult[]; errors?: string[] }> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { data: settings } = await supabase.from("site_settings").select("*").eq("id", 1).maybeSingle();
  let queries: string[] = (settings?.lead_queries as string[] | null)?.filter(Boolean) ?? [];
  if (!queries.length) {
    const { data: props } = await supabase.from("properties").select("*").eq("is_published", true);
    queries = defaultQueries((props ?? []) as Property[]);
  }
  if (!queries.length) return { error: "No search terms. Add some below, or publish a listing with a locality." };
  const { finds, errors } = await findLeads(queries, new URL(SITE_URL).hostname);
  return { ok: true, finds, errors, message: `${finds.length} post${finds.length === 1 ? "" : "s"} found. Keep the ones you want to follow up.` };
}

/** Saves one post the admin chose to follow up: link, title, site and search term only. */
export async function keepLead(f: { url: string; title: string; host: string; query: string; age: string | null }): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  if (!/^https?:\/\/\S+$/i.test(f.url)) return { error: "Invalid link." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("lead_finds")
    .upsert({ url: f.url.slice(0, 2000), title: f.title.slice(0, 300), host: f.host.slice(0, 200), query: f.query.slice(0, 150), age: f.age?.slice(0, 60) ?? null, snippet: null }, { onConflict: "url", ignoreDuplicates: true });
  if (error) return { error: /lead_finds|schema cache|does not exist/i.test(error.message) ? NEEDS_0004 : error.message };
  revalidatePath("/admin/leads");
  return { ok: true };
}

export async function saveLeadQueries(text: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const queries = [...new Set(text.split("\n").map((q) => q.trim().slice(0, 150)).filter(Boolean))].slice(0, MAX_QUERIES);
  const supabase = await createClient();
  const { error } = await supabase.from("site_settings").update({ lead_queries: queries.length ? queries : null }).eq("id", 1);
  if (error) return { error: missingColumn(error.message) ? NEEDS_0004 : error.message };
  revalidatePath("/admin/leads");
  return { ok: true, message: queries.length ? `${queries.length} search term${queries.length === 1 ? "" : "s"} saved.` : "Cleared: terms are built from your listings." };
}

export async function setLeadStatus(id: string, status: LeadStatus): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  if (!["new", "reviewed", "replied", "ignored"].includes(status)) return { error: "Invalid status." };
  const supabase = await createClient();
  const { error } = await supabase.from("lead_finds").update({ status }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/leads");
  return { ok: true };
}

// ───────── Land records and location ─────────

const NEEDS_0005 = "Run the 0005 database update first (supabase/migrations/0005_land_records.sql).";
const DOC_KINDS = ["7/12", "8A", "map", "other"];

export async function addLandDocs(propertyId: string, kind: string, items: { path: string; mime: string; label: string }[]): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  if (!DOC_KINDS.includes(kind)) return { error: "Invalid document type." };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("property_documents").select("sort_order").eq("property_id", propertyId);
  const startAt = Math.max(-1, ...(existing ?? []).map((x) => x.sort_order)) + 1;
  const rows = items
    .filter((it) => it.path.startsWith(`${propertyId}/`))
    .map((it, k) => ({ property_id: propertyId, kind, label: it.label.slice(0, 120) || null, storage_path: it.path, mime: it.mime.slice(0, 80), sort_order: startAt + k }));
  const { error } = await supabase.from("property_documents").insert(rows);
  if (error) return { error: /property_documents|schema cache|does not exist/i.test(error.message) ? NEEDS_0005 : error.message };
  revalidatePath(`/admin/properties/${propertyId}`);
  refresh();
  return { ok: true };
}

export async function setLandDocShare(id: string, share: boolean): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase.from("property_documents").update({ share }).eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteLandDoc(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { data: doc } = await supabase.from("property_documents").select("storage_path").eq("id", id).maybeSingle();
  if (!doc) return { error: "Document not found." };
  await supabase.storage.from("property-docs").remove([doc.storage_path]);
  const { error } = await supabase.from("property_documents").delete().eq("id", id);
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

/** Opens a short Google Maps link (maps.app.goo.gl) on the server and reads the coordinates from where it leads. */
export async function resolveMapLink(url: string): Promise<{ lat?: number; lng?: number; error?: string }> {
  await requireAdmin();
  let u: URL;
  try { u = new URL(url); } catch { return { error: "Not a link." }; }
  if (u.protocol !== "https:" || !/^(maps\.app\.goo\.gl|goo\.gl)$/i.test(u.hostname)) return { error: "Only Google Maps short links can be opened here." };
  let next = u.toString();
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetch(next, { redirect: "manual", cache: "no-store", signal: AbortSignal.timeout(10000) }).catch(() => null);
    const loc = res?.headers.get("location");
    if (!loc) {
      // Some short links answer with the full page; look for coordinates in it.
      const html = res ? (await res.text()).slice(0, 300000) : "";
      const c = parseCoords(html.match(/https:\/\/www\.google\.[^"'\s]*\/maps\/[^"'\s]+/)?.[0] ?? "") ?? parseCoords(html.match(/@-?\d+\.\d+,-?\d+\.\d+/)?.[0] ?? "");
      return c ? c : { error: "No location found in that link. Copy the coordinates from Google Maps instead." };
    }
    const target = new URL(loc, next);
    const c = parseCoords(target.toString());
    if (c) return c;
    if (!/(^|\.)google\.[a-z.]+$|(^|\.)goo\.gl$/i.test(target.hostname)) return { error: "That link does not lead to Google Maps." };
    next = target.toString();
  }
  return { error: "No location found in that link." };
}

// ───────── Commercial search ─────────

const NEEDS_0006 = "Run the 0006 database update first (supabase/migrations/0006_commercial.sql).";

export type CommercialGroupKey = "office-sale" | "office-rent" | "shop-sale" | "shop-rent";
export type CommercialResult = ActionResult & {
  locality?: string;
  groups?: Record<CommercialGroupKey, GroupStats>;
  benchmark?: { office: number | null; shop: number | null; year: string | null };
  rejected?: Record<string, number>;
  results?: number;
  searched?: number;
  manual?: number;
  errors?: string[];
};

/** Searches the web for one locality's offices and shops, adds the admin's own entries, and returns the analysis. Nothing found is stored. */
export async function runCommercialSearch(locality: string): Promise<CommercialResult> {
  await requireAdmin();
  if (!IGR_LOCALITIES.some((l) => l.name === locality)) return { error: "Choose a locality from the list." };
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const [found, manualRes, rateRes] = await Promise.all([
    searchCommercial(locality),
    supabase.from("commercial_listings").select("*").eq("locality", locality),
    supabase.from("market_rates").select("*").ilike("city", "Pune").ilike("locality", locality).limit(1),
  ]);
  const manual: Listing[] = (manualRes.data ?? []).map((m) => ({
    url: m.url ?? "",
    site: m.url ? siteOf(m.url) || "added by you" : "added by you",
    title: m.note || `${m.kind === "office" ? "Office" : "Shop"} added by you`,
    kind: m.kind,
    deal: m.deal,
    price: Number(m.price),
    areaSqft: Number(m.area_sqft),
    basis: m.area_basis,
    rate: Math.round((Number(m.price) / Number(m.area_sqft)) * 100) / 100,
    age: null,
    manual: true,
  }));
  const all = [...found.listings, ...manual];
  const pick = (kind: string, deal: string) => groupStats(all.filter((l) => l.kind === kind && l.deal === deal));
  const rate = rateRes.data?.[0] as MarketRate | undefined;
  return {
    ok: true,
    locality,
    groups: { "office-sale": pick("office", "sale"), "office-rent": pick("office", "rent"), "shop-sale": pick("shop", "sale"), "shop-rent": pick("shop", "rent") },
    benchmark: { office: rate?.office_rate_sqft ?? null, shop: rate?.shop_rate_sqft ?? null, year: rate?.rate_year ?? null },
    rejected: found.rejected,
    results: found.results,
    searched: found.searched,
    manual: manual.length,
    errors: [...found.errors, ...(manualRes.error && !/commercial_listings|schema cache|does not exist/i.test(manualRes.error.message) ? [manualRes.error.message] : [])],
  };
}

export async function addCommercialListing(input: { locality: string; kind: string; deal: string; price: number; area: number; basis: string; url: string; note: string }): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  if (!IGR_LOCALITIES.some((l) => l.name === input.locality)) return { error: "Choose a locality from the list." };
  if (!["office", "shop"].includes(input.kind) || !["sale", "rent"].includes(input.deal)) return { error: "Choose type and sale / rent." };
  if (!(input.price > 0) || !(input.area > 0)) return { error: "Enter price and area." };
  const url = input.url.trim();
  if (url && !/^https?:\/\/\S+$/i.test(url)) return { error: "The link must start with http:// or https://" };
  const supabase = await createClient();
  const { error } = await supabase.from("commercial_listings").insert({
    locality: input.locality,
    kind: input.kind,
    deal: input.deal,
    price: input.price,
    area_sqft: input.area,
    area_basis: ["carpet", "built-up", "super built-up"].includes(input.basis) ? input.basis : null,
    url: url || null,
    note: input.note.trim().slice(0, 300) || null,
  });
  if (error) return { error: /commercial_listings|schema cache|does not exist/i.test(error.message) ? NEEDS_0006 : error.message };
  return { ok: true };
}

export async function listCommercialListings(locality: string): Promise<{ rows: { id: string; kind: string; deal: string; price: number; area_sqft: number; url: string | null; note: string | null }[]; error?: string }> {
  await requireAdmin();
  if (isDemoMode) return { rows: [] };
  const supabase = await createClient();
  const { data, error } = await supabase.from("commercial_listings").select("id, kind, deal, price, area_sqft, url, note").eq("locality", locality).order("created_at", { ascending: false });
  if (error) return { rows: [], error: /commercial_listings|schema cache|does not exist/i.test(error.message) ? NEEDS_0006 : error.message };
  return { rows: data ?? [] };
}

export async function deleteCommercialListing(id: string): Promise<ActionResult> {
  await requireAdmin();
  if (isDemoMode) return DEMO_ERR;
  const supabase = await createClient();
  const { error } = await supabase.from("commercial_listings").delete().eq("id", id);
  return error ? { error: error.message } : { ok: true };
}
