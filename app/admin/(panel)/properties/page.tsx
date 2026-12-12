import Link from "next/link";
import { Plus } from "lucide-react";
import { adminListProperties } from "@/lib/data";
import { PropertyTable } from "@/components/admin/PropertyTable";
import { publishGaps } from "@/lib/validation";
import { coverImage, formatINRShort, mainPrice } from "@/lib/format";

export default async function AdminProperties() {
  const props = await adminListProperties();
  const rows = props.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    category: p.category,
    deal_type: p.deal_type,
    location: [p.locality, p.city].filter(Boolean).join(", "),
    price: p.price_on_request ? "On request" : formatINRShort(mainPrice(p)) + (p.deal_type === "rent" && mainPrice(p) ? "/mo" : ""),
    cover: coverImage(p),
    is_published: p.is_published,
    is_featured: p.is_featured,
    is_unlisted: !!p.is_unlisted,
    status: p.status,
    display_order: p.display_order,
    gaps: publishGaps(p, p.property_images?.length ?? 0),
    updated_at: p.updated_at,
  }));
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl">Properties</h1>
          <p className="text-sm text-slate">All listings. <b>Public</b> ones appear on the website; <b>Private link</b> ones open only for people you send the link to.</p>
        </div>
        <Link href="/admin/properties/new" className="btn-primary"><Plus className="h-4 w-4" /> Add property</Link>
      </div>
      <PropertyTable rows={rows} />
    </div>
  );
}
