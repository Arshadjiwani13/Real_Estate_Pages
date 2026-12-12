import type { Metadata } from "next";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getCities, searchProperties } from "@/lib/data";
import { CATEGORIES } from "@/lib/options";
import type { Category, DealType, PropertyFilters } from "@/lib/types";
import { PropertyCard } from "@/components/property/PropertyCard";

export const metadata: Metadata = {
  title: "Flats, plots, land and commercial property for sale and rent in Pune & Yavatmal",
  description: "Current list of flats, houses, plots, agricultural land, shops and offices for sale and rent in Pune and Yavatmal, with photos, area and price.",
  alternates: { canonical: "/properties" },
};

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

  const active = [f.category, f.deal, f.city, f.minPrice, f.maxPrice, f.bhk, f.sort, f.q].filter((v) => v != null && v !== "").length;
  const sel = "rounded-full border border-ink/15 bg-white px-4 py-2.5 text-sm outline-none transition hover:border-ink focus:border-accent";

  return (
    <div className="container-x py-12 lg:py-16">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">{t.listing.results(results.length)}</p>
          <h1 className="font-display text-5xl sm:text-7xl">{heading}</h1>
        </div>
        {f.q && <p className="text-sm text-slate">“{f.q}”</p>}
      </div>

      <details className="group sticky top-[72px] z-30 -mx-5 mb-10 border-y border-ink/10 bg-paper/95 px-5 py-3 backdrop-blur sm:-mx-8 sm:px-8 lg:open:block" open>
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold lg:hidden">
          <SlidersHorizontal className="h-4 w-4 text-accent" /> {t.listing.filters} {active > 0 && <span className="chip bg-accent text-white">{active}</span>}
        </summary>
        <form action="/properties" className="mt-3 flex flex-col gap-2 lg:mt-0 lg:flex-row lg:flex-wrap lg:items-center">
          {f.q && <input type="hidden" name="q" value={f.q} />}
          <select name="category" aria-label={t.listing.category} defaultValue={f.category ?? ""} className={sel}>
            <option value="">{t.listing.category}: {t.listing.any}</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{t.category[c]}</option>)}
          </select>
          <select name="deal" aria-label={t.listing.deal} defaultValue={f.deal ?? ""} className={sel}>
            <option value="">{t.listing.deal}</option>
            <option value="sale">{t.deal.sale}</option>
            <option value="rent">{t.deal.rent}</option>
          </select>
          {cities.length > 1 && (
            <select name="city" aria-label={t.listing.city} defaultValue={f.city ?? ""} className={sel}>
              <option value="">{t.listing.anyCity}</option>
              {cities.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          )}
          <select name="bhk" aria-label={t.listing.bhk} defaultValue={f.bhk ?? ""} className={sel}>
            <option value="">{t.listing.bhk}: {t.listing.any}</option>
            {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n} BHK</option>)}
            <option value="5">5+ BHK</option>
          </select>
          <div className="flex gap-2">
            <input name="min" type="number" min={0} inputMode="numeric" aria-label={t.listing.min} placeholder={t.listing.min} defaultValue={f.minPrice} className={`${sel} w-full lg:w-32`} />
            <input name="max" type="number" min={0} inputMode="numeric" aria-label={t.listing.max} placeholder={t.listing.max} defaultValue={f.maxPrice} className={`${sel} w-full lg:w-32`} />
          </div>
          <select name="sort" aria-label={t.listing.sort} defaultValue={f.sort ?? ""} className={`${sel} lg:ml-auto`}>
            <option value="">{t.listing.sort}</option>
            <option value="newest">{t.listing.newest}</option>
            <option value="price_asc">{t.listing.priceAsc}</option>
            <option value="price_desc">{t.listing.priceDesc}</option>
          </select>
          <div className="flex gap-2">
            <button className="btn-primary flex-1">{t.listing.apply}</button>
            {active > 0 && <Link href="/properties" className="btn-outline">{t.listing.reset}</Link>}
          </div>
        </form>
      </details>

      {results.length ? (
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 xl:grid-cols-3">
          {results.map((p, i) => <PropertyCard key={p.id} p={p} t={t} locale={locale} priority={i < 3} index={i + 1} />)}
        </div>
      ) : (
        <div className="rounded-[2rem] border border-dashed border-ink/20 p-14 text-center">
          <p className="font-display text-3xl">{t.listing.noResults}</p>
          <p className="mt-2 text-slate">{t.listing.noResultsHint}</p>
          <Link href="/properties" className="btn-outline mt-6">{t.listing.reset}</Link>
        </div>
      )}
    </div>
  );
}
