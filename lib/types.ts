export type Category = "residential" | "commercial" | "plot" | "agricultural";
export type DealType = "sale" | "rent";
export type ListingStatus = "available" | "under_negotiation" | "sold" | "rented";
export type EnquiryStatus = "new" | "contacted" | "closed";
export type AreaUnit = "sqft" | "sqm" | "acre" | "guntha" | "hectare";

export interface Landmark {
  name: string;
  distance?: string;
}

export interface PropertyImage {
  id: string;
  property_id: string;
  url: string;
  storage_path?: string | null;
  alt?: string | null;
  sort_order: number;
  is_cover: boolean;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  category: Category;
  deal_type: DealType;
  is_published: boolean;
  is_featured: boolean;
  status: ListingStatus;
  display_order: number;
  /** Link-only: reachable by its link, hidden from lists and search engines. */
  is_unlisted?: boolean;
  status_changed_at?: string | null;

  title_hi?: string | null;
  description?: string | null;
  description_hi?: string | null;
  sub_type?: string | null;

  price?: number | null;
  monthly_rent?: number | null;
  security_deposit?: number | null;
  maintenance?: number | null;
  price_negotiable: boolean;
  price_on_request: boolean;

  carpet_area?: number | null;
  built_up_area?: number | null;
  super_built_up_area?: number | null;
  plot_area?: number | null;
  area_unit: AreaUnit;

  bhk?: number | null;
  bathrooms?: number | null;
  balconies?: number | null;
  floor_no?: number | null;
  total_floors?: number | null;
  facing?: string | null;
  furnishing?: string | null;
  covered_parking?: number | null;
  open_parking?: number | null;
  property_age?: string | null;
  possession?: string | null;
  available_from?: string | null;
  amenities: string[];
  washrooms?: number | null;
  frontage_ft?: number | null;

  zoning?: string | null;
  road_width_ft?: number | null;
  boundary_wall?: boolean | null;
  corner_plot?: boolean | null;
  water_source?: string | null;
  electricity?: boolean | null;
  soil_notes?: string | null;

  ownership?: string | null;
  rera_no?: string | null;
  oc_cc_status?: string | null;
  clear_title?: boolean | null;

  city?: string | null;
  locality?: string | null;
  address?: string | null;
  pincode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  show_exact_location: boolean;
  landmarks: Landmark[];

  video_url?: string | null;
  floor_plan_url?: string | null;
  brochure_url?: string | null;

  created_at: string;
  updated_at: string;

  property_images?: PropertyImage[];
}

export interface PropertyPrivate {
  property_id: string;
  survey_no?: string | null;
  private_notes?: string | null;
}

export interface Enquiry {
  id: string;
  property_id: string | null;
  property_title: string | null;
  name: string;
  phone: string;
  email: string | null;
  message: string | null;
  status: EnquiryStatus;
  is_broker?: boolean;
  /** Channel the visitor came from: ?src= tag of a shared link, or "ref:<site>". */
  source?: string | null;
  created_at: string;
}

export interface SiteSettings {
  brand_name: string;
  tagline?: string | null;
  tagline_hi?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  email?: string | null;
  office_address?: string | null;
  about?: string | null;
  about_hi?: string | null;
  /** Sold / rented listings leave the site after this many days. 0 = keep showing. */
  hide_closed_after_days?: number | null;
  lead_queries?: string[] | null;
}

export interface LeadFind {
  id: string;
  url: string;
  title: string | null;
  snippet: string | null;
  host: string | null;
  query: string | null;
  age: string | null;
  status: "new" | "reviewed" | "replied" | "ignored";
  found_at: string;
}

export interface PropertyFilters {
  category?: Category;
  deal?: DealType;
  city?: string;
  q?: string;
  minPrice?: number;
  maxPrice?: number;
  bhk?: number;
  sort?: "newest" | "price_asc" | "price_desc";
}

export interface MarketRate {
  id: string;
  city: string;
  locality: string;
  flat_rate_sqft: number | null;
  land_rate_sqft: number | null;
  office_rate_sqft?: number | null;
  shop_rate_sqft?: number | null;
  rate_year: string;
  zone_ref?: string | null;
  is_visible: boolean;
  display_order: number;
}

export interface LandDoc {
  id: string;
  property_id: string;
  kind: "7/12" | "8A" | "map" | "other";
  label: string | null;
  storage_path: string;
  mime: string | null;
  share: boolean;
  sort_order: number;
  created_at: string;
}
