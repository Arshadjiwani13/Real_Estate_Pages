import type { Metadata } from "next";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getCities, searchProperties } from "@/lib/data";
import { CATEGORIES } from "@/lib/options";
import type { Category, DealType, PropertyFilters } from "@/lib/types";
import { PropertyCard } from "@/components/property/PropertyCard";

export const metadata: Metadata = { title: "Properties" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
const num = (v: string | undefined) => (v && !Number.isNaN(Number(v)) ? Number(v) : undefined);

function parseFilters(sp: SP): PropertyFilters {
  const category = one(sp.category);
  const deal = one(sp.deal);
  const sort = one(sp.sort);
  return {
    category: CATEGORIES.includes(category as Category) ? (category as Category) : undefined,
    deal: deal === "sale" || deal === "rent" ? (deal as DealType) : undefined,
    city: one(sp.city),
    q: one(sp.q)?.slice(0, 80),
    minPrice: num(one(sp.min)),
    maxPrice: num(one(sp.max)),
    bhk: num(one(sp.bhk)),
    sort: sort === "price_asc" || sort === "price_desc" || sort === "newest" ? sort : undefined,
  };
}

export default async function PropertiesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const f = parseFilters(sp);
  const [{ t, locale }, results, cities] = await Promise.all([getDictionary(), searchProperties(f), getCities()]);

  const heading = f.category ? t.category[f.category] : f.deal ? t.deal[f.deal] : t.listing.title;

  return (
    <div className="container-x py-12">
      <div className="mb-8">
        <p className="eyebrow mb-2">{t.listing.results(results.length)}</p>
        <h1 className="font-display text-4xl">{heading}</h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <aside>
          <details className="card group p-5 lg:open:block" open>
            <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold lg:pointer-events-none">
              <SlidersHorizontal className="h-4 w-4 text-gold" /> {t.listing.filters}
            </summary>
            <form action="/properties" className="mt-5 space-y-5">
              {f.q && <input type="hidden" name="q" value={f.q} />}
              <div>
                <label className="label" htmlFor="category">{t.listing.category}</label>
                <select id="category" name="category" defaultValue={f.category ?? ""} className="input">
                  <option value="">{t.listing.any}</option>
                  {CATEGORIES.map((c) => <option key={c} value={c}>{t.category[c]}</option>)}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="deal">{t.listing.deal}</label>
                <select id="deal" name="deal" defaultValue={f.deal ?? ""} className="input">
                  <option value="">{t.listing.any}</option>
                  <option value="sale">{t.deal.sale}</option>
                  <option value="rent">{t.deal.rent}</option>
                </select>
              </div>
              {cities.length > 1 && (
                <div>
                  <label className="label" htmlFor="city">{t.listing.city}</label>
                  <select id="city" name="city" defaultValue={f.city ?? ""} className="input">
                    <option value="">{t.listing.anyCity}</option>
                    {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}
              <div>
                <span className="label">{t.listing.budget}</span>
                <div className="grid grid-cols-2 gap-2">
                  <input name="min" type="number" min={0} inputMode="numeric" placeholder={t.listing.min} defaultValue={f.minPrice} className="input" />
                  <input name="max" type="number" min={0} inputMode="numeric" placeholder={t.listing.max} defaultValue={f.maxPrice} className="input" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="bhk">{t.listing.bhk}</label>
                <select id="bhk" name="bhk" defaultValue={f.bhk ?? ""} className="input">
                  <option value="">{t.listing.any}</option>
                  {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} BHK</option>)}
                  <option value="5">5+ BHK</option>
                </select>
              </div>
              <div>
                <label className="label" htmlFor="sort">{t.listing.sort}</label>
                <select id="sort" name="sort" defaultValue={f.sort ?? ""} className="input">
                  <option value="">—</option>
                  <option value="newest">{t.listing.newest}</option>
                  <option value="price_asc">{t.listing.priceAsc}</option>
                  <option value="price_desc">{t.listing.priceDesc}</option>
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button className="btn-primary flex-1">{t.listing.apply}</button>
                <Link href="/properties" className="btn-outline">{t.listing.reset}</Link>
              </div>
            </form>
          </details>
        </aside>

        <section>
          {results.length ? (
            <div className="grid gap-7 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((p, i) => <PropertyCard key={p.id} p={p} t={t} locale={locale} priority={i < 3} />)}
            </div>
          ) : (
            <div className="card p-12 text-center">
              <p className="font-display text-2xl">{t.listing.noResults}</p>
              <p className="mt-2 text-slate">{t.listing.noResultsHint}</p>
              <Link href="/properties" className="btn-outline mt-6">{t.listing.reset}</Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
