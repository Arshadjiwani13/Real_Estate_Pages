import type { MetadataRoute } from "next";
import { getPublishedProperties } from "@/lib/data";
import { SITE_URL } from "@/lib/env";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const props = await getPublishedProperties();
  const statics = ["", "/properties", "/stamp-duty-calculator", "/about", "/contact"].map((p) => ({ url: `${SITE_URL}${p}`, changeFrequency: "weekly" as const }));
  return [
    ...statics,
    ...props.map((p) => ({ url: `${SITE_URL}/properties/${p.slug}`, lastModified: p.updated_at, changeFrequency: "weekly" as const })),
  ];
}
