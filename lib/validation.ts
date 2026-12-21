import { z } from "zod";
import type { Property } from "./types";

export const enquirySchema = z.object({
  property_id: z.string().max(64).optional().nullable(),
  property_slug: z.string().max(200).optional().nullable(),
  is_broker: z.union([z.boolean(), z.literal("on")]).optional(),
  source: z.string().trim().toLowerCase().max(60).regex(/^[a-z0-9][a-z0-9.:-]{0,59}$/).optional().nullable().catch(null),
  name: z.string().trim().min(2, "Please enter your name").max(100),
  phone: z
    .string()
    .trim()
    .min(7)
    .max(20)
    .regex(/^[+\d][\d\s-]{6,19}$/, "Please enter a valid phone number"),
  email: z.union([z.literal(""), z.email().max(200)]).optional(),
  message: z.string().trim().max(2000).optional(),
  // honeypot + timing (anti-spam)
  website: z.string().max(0).optional(),
  started_at: z.coerce.number().optional(),
});

/** Bare minimum to save a listing (kept hidden until published). */
export const draftSchema = z.object({
  title: z.string().trim().min(3, "Title is required").max(150),
  category: z.enum(["residential", "commercial", "plot", "agricultural"]),
  deal_type: z.enum(["sale", "rent"]),
});

/** What a listing needs before it can be shown publicly. Returns human-readable gaps. */
export function publishGaps(
  p: Pick<
    Property,
    | "city"
    | "locality"
    | "carpet_area"
    | "built_up_area"
    | "super_built_up_area"
    | "plot_area"
    | "price"
    | "monthly_rent"
    | "price_on_request"
    | "deal_type"
  >,
  imageCount: number,
): string[] {
  const gaps: string[] = [];
  if (!p.city?.trim()) gaps.push("City");
  if (!p.locality?.trim()) gaps.push("Locality");
  if (p.carpet_area == null && p.built_up_area == null && p.super_built_up_area == null && p.plot_area == null)
    gaps.push("An area value");
  const price = p.deal_type === "rent" ? p.monthly_rent : p.price;
  if (!p.price_on_request && price == null) gaps.push(p.deal_type === "rent" ? "Monthly rent (or Price on request)" : "Price (or Price on request)");
  if (imageCount < 1) gaps.push("At least 1 photo");
  return gaps;
}

/** Soft "listing completeness" score (0–100) shown to the admin as a nudge. */
export function completeness(p: Partial<Property>, imageCount: number): number {
  const checks = [
    !!p.title,
    !!p.description && p.description.length > 80,
    !!p.city && !!p.locality,
    p.price != null || p.monthly_rent != null || !!p.price_on_request,
    p.carpet_area != null || p.built_up_area != null || p.plot_area != null,
    imageCount >= 1,
    imageCount >= 4,
    !!p.sub_type,
    p.category === "residential" ? p.bhk != null : true,
    (p.amenities?.length ?? 0) > 0 || p.category === "agricultural" || p.category === "plot",
    !!p.ownership,
    (p.landmarks?.length ?? 0) > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}
