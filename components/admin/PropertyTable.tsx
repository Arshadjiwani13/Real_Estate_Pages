"use client";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, ImageOff, Pencil, Search, Star, Trash2 } from "lucide-react";
import { deleteProperty, duplicateProperty, setFeatured, setStatus, setDisplayOrder, setVisibility, type Visibility } from "@/app/admin/actions";
import type { Category, DealType, ListingStatus } from "@/lib/types";

export type Row = {
  id: string;
  slug: string;
  title: string;
  category: Category;
  deal_type: DealType;
  location: string;
  price: string;
  cover: string | null;
  is_published: boolean;
  is_featured: boolean;
  is_unlisted: boolean;
  status: ListingStatus;
  display_order: number;
  gaps: string[];
  updated_at: string;
};

const CAT: Record<Category, string> = { residential: "Residential", commercial: "Commercial", plot: "Plot", agricultural: "Agricultural" };

export function PropertyTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [q, setQ] = useState("");
  const [view, setView] = useState<"all" | "live" | "private" | "hidden">("all");
  const [msg, setMsg] = useState<string | null>(null);

  const list = useMemo(
    () =>
      rows.filter(
        (r) =>
          (view === "all" || (view === "live" ? r.is_published && !r.is_unlisted : view === "private" ? r.is_published && r.is_unlisted : !r.is_published)) &&
          (!q || `${r.title} ${r.location}`.toLowerCase().includes(q.toLowerCase())),
      ),
    [rows, q, view],
  );

  const run = (fn: () => Promise<{ error?: string; id?: string }>, after?: (id?: string) => void) =>
    start(async () => {
      setMsg(null);
      const res = await fn();
      if (res.error) setMsg(res.error);
      else {
        after?.(res.id);
        router.refresh();
      }
    });

  return (
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-line p-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or location" className="input pl-9" />
        </div>
        <div className="flex rounded-full bg-mist p-1 text-xs font-medium">
          {(["all", "live", "private", "hidden"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-full px-3 py-1.5 capitalize ${view === v ? "bg-white shadow-sm" : "text-slate"}`}>
              {v === "live" ? "Public" : v}
            </button>
          ))}
        </div>
      </div>
      {msg && <p className="border-b border-line bg-danger/10 px-4 py-2.5 text-sm text-danger">{msg}</p>}

      {list.length === 0 ? (
        <p className="p-10 text-center text-sm text-slate">No properties yet. Click “Add property” to create the first listing.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-mist/60 text-left text-xs uppercase tracking-wide text-slate">
              <tr>
                <th className="px-4 py-3 font-medium">Property</th>
                <th className="px-3 py-3 font-medium">Price</th>
                <th className="px-3 py-3 font-medium">Status</th>
                <th className="px-3 py-3 font-medium" title="Lower numbers appear first">Order</th>
                <th className="px-3 py-3 text-center font-medium">Who can see</th>
                <th className="px-3 py-3 text-center font-medium">Featured</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-line ${pending ? "opacity-60" : ""}`}>
              {list.map((r) => (
                <tr key={r.id} className="align-middle">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-md bg-mist">
                        {r.cover ? <Image src={r.cover} alt="" fill sizes="64px" className="object-cover" /> : <ImageOff className="m-auto mt-3.5 h-5 w-5 text-slate" />}
                      </div>
                      <div className="min-w-0">
                        <Link href={`/admin/properties/${r.id}`} className="line-clamp-1 font-medium hover:text-accent">{r.title}</Link>
                        <p className="text-xs text-slate">
                          {CAT[r.category]} · {r.deal_type === "sale" ? "Sale" : "Rent"}{r.location && ` · ${r.location}`}
                          {r.is_unlisted && <span className="ml-1.5 rounded-full bg-ink px-1.5 py-0.5 text-[10px] font-medium text-white">Private link</span>}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3">{r.price || "—"}</td>
                  <td className="px-3 py-3">
                    <select
                      value={r.status}
                      onChange={(e) => run(() => setStatus(r.id, e.target.value as ListingStatus))}
                      className="rounded-md border border-line bg-white px-2 py-1 text-xs"
                    >
                      <option value="available">Available</option>
                      <option value="under_negotiation">Under negotiation</option>
                      <option value="sold">Sold</option>
                      <option value="rented">Rented</option>
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="number"
                      defaultValue={r.display_order}
                      onBlur={(e) => Number(e.target.value) !== r.display_order && run(() => setDisplayOrder(r.id, Number(e.target.value)))}
                      className="w-16 rounded-md border border-line bg-white px-2 py-1 text-xs"
                    />
                  </td>
                  <td className="px-3 py-3 text-center">
                    <select
                      value={!r.is_published ? "hidden" : r.is_unlisted ? "private" : "public"}
                      title={!r.is_published && r.gaps.length ? `Needs: ${r.gaps.join(", ")}` : undefined}
                      onChange={(e) => run(() => setVisibility(r.id, e.target.value as Visibility))}
                      className="rounded-md border border-line bg-white px-2 py-1 text-xs"
                    >
                      <option value="hidden">Hidden</option>
                      <option value="private">Private link</option>
                      <option value="public">Public</option>
                    </select>
                  </td>
                  <td className="px-3 py-3 text-center">
                    <button aria-label="Featured" onClick={() => run(() => setFeatured(r.id, !r.is_featured))}>
                      <Star className={`mx-auto h-5 w-5 ${r.is_featured ? "fill-accent text-accent" : "text-slate/50"}`} />
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Link href={`/admin/properties/${r.id}`} className="rounded-md p-2 hover:bg-mist" title="Edit"><Pencil className="h-4 w-4" /></Link>
                      {r.is_published && (
                        <Link href={`/properties/${r.slug}`} target="_blank" className="rounded-md p-2 hover:bg-mist" title="View on site"><ExternalLink className="h-4 w-4" /></Link>
                      )}
                      <button className="rounded-md p-2 hover:bg-mist" title="Duplicate" onClick={() => run(() => duplicateProperty(r.id), (id) => id && router.push(`/admin/properties/${id}`))}>
                        <Copy className="h-4 w-4" />
                      </button>
                      <button
                        className="rounded-md p-2 text-danger hover:bg-danger/10"
                        title="Delete"
                        onClick={() => {
                          if (confirm(`Delete "${r.title}" permanently? Photos will also be removed. This cannot be undone.`)) run(() => deleteProperty(r.id));
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
