import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { adminGetProperty, adminListDocs } from "@/lib/data";
import { LandRecords } from "@/components/admin/LandRecords";
import { completeness, publishGaps } from "@/lib/validation";
import { PropertyForm } from "@/components/admin/PropertyForm";
import { MediaManager } from "@/components/admin/MediaManager";
import { DocumentUploader } from "@/components/admin/DocumentUploader";
import { PublishPanel } from "@/components/admin/PublishPanel";

export default async function EditProperty({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ created?: string }> }) {
  const [{ id }, { created }] = await Promise.all([params, searchParams]);
  const res = await adminGetProperty(id);
  if (!res) notFound();
  const { property: p, priv } = res;
  const { docs, missing } = await adminListDocs(p.id);
  const images = p.property_images ?? [];

  return (
    <div>
      <Link href="/admin/properties" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate hover:text-ink"><ArrowLeft className="h-4 w-4" /> Properties</Link>
      <h1 className="font-display mb-1 line-clamp-2 text-3xl">{p.title}</h1>
      <p className="mb-6 text-sm text-slate">Last updated {new Date(p.updated_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</p>
      {created && (
        <p className="mb-6 flex items-center gap-2 rounded-xl bg-success/10 p-3 text-sm text-success">
          <CheckCircle2 className="h-4 w-4" /> Draft saved. Add photos on the right, then choose “Private link” or “Public” under “Who can see this property”.
        </p>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="order-2 min-w-0 xl:order-1">
          <PropertyForm property={p} priv={priv} />
        </div>
        <aside className="order-1 space-y-5 xl:order-2 xl:sticky xl:top-6 xl:self-start">
          <PublishPanel id={p.id} slug={p.slug} published={p.is_published} featured={p.is_featured} unlisted={!!p.is_unlisted} gaps={publishGaps(p, images.length)} score={completeness(p, images.length)} />
          <MediaManager propertyId={p.id} images={images} />
          <LandRecords propertyId={p.id} docs={docs} missing={missing} unlisted={!!p.is_unlisted} />
          <DocumentUploader propertyId={p.id} floorPlan={p.floor_plan_url} brochure={p.brochure_url} />
        </aside>
      </div>
    </div>
  );
}
