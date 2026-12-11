import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PropertyForm } from "@/components/admin/PropertyForm";

export default function NewProperty() {
  return (
    <div>
      <Link href="/admin/properties" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate hover:text-ink"><ArrowLeft className="h-4 w-4" /> Properties</Link>
      <h1 className="font-display mb-1 text-3xl">Add property</h1>
      <p className="mb-6 text-sm text-slate">Fill in the basics and save. You can add photos and publish on the next screen.</p>
      <div className="max-w-3xl">
        <PropertyForm />
      </div>
    </div>
  );
}
