import Link from "next/link";
import { ArrowRight, Eye, EyeOff, MessageSquare, Star, Tag } from "lucide-react";
import { adminListEnquiries, adminListProperties } from "@/lib/data";

export default async function Dashboard() {
  const [props, enquiries] = await Promise.all([adminListProperties(), adminListEnquiries()]);
  const stats = [
    { label: "Total listings", value: props.length, icon: Tag },
    { label: "Visible on site", value: props.filter((p) => p.is_published).length, icon: Eye },
    { label: "Hidden / drafts", value: props.filter((p) => !p.is_published).length, icon: EyeOff },
    { label: "Featured", value: props.filter((p) => p.is_featured).length, icon: Star },
    { label: "New enquiries", value: enquiries.filter((e) => e.status === "new").length, icon: MessageSquare },
  ];
  const recent = enquiries.slice(0, 6);
  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-3xl">Dashboard</h1>
        <p className="text-sm text-slate">Overview of listings and buyer interest.</p>
      </div>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="card p-5">
            <Icon className="h-5 w-5 text-accent" />
            <p className="font-display mt-3 text-3xl">{value}</p>
            <p className="text-xs text-slate">{label}</p>
          </div>
        ))}
      </div>
      <div className="card">
        <div className="flex items-center justify-between border-b border-line p-5">
          <h2 className="font-semibold">Recent enquiries</h2>
          <Link href="/admin/enquiries" className="flex items-center gap-1 text-sm text-accent">All <ArrowRight className="h-4 w-4" /></Link>
        </div>
        {recent.length ? (
          <ul className="divide-y divide-line">
            {recent.map((e) => (
              <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm">
                <div>
                  <p className="font-medium">{e.name} <span className="text-slate">· {e.phone}</span></p>
                  <p className="text-xs text-slate">{e.property_title ?? "General enquiry"}</p>
                </div>
                <div className="flex items-center gap-3">
                  {e.status === "new" && <span className="chip bg-accent text-white">New</span>}
                  <span className="text-xs text-slate">{new Date(e.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="p-5 text-sm text-slate">No enquiries yet.</p>
        )}
      </div>
    </div>
  );
}
