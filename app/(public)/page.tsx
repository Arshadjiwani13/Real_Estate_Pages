import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Building2, FileCheck2, Handshake, Home, LandPlot, Sprout, BadgeIndianRupee } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getFeaturedProperties, getPublishedProperties, getSettings } from "@/lib/data";
import { coverImage } from "@/lib/format";
import { CATEGORIES } from "@/lib/options";
import { PropertyCard } from "@/components/property/PropertyCard";
import { SearchBar } from "@/components/site/SearchBar";

const CAT_ICON = { residential: Home, commercial: Building2, plot: LandPlot, agricultural: Sprout };
const WHY_ICON = [Handshake, FileCheck2, BadgeIndianRupee];

export default async function HomePage() {
  const [{ t, locale }, featured, all, s] = await Promise.all([
    getDictionary(),
    getFeaturedProperties(6),
    getPublishedProperties(),
    getSettings(),
  ]);
  const heroImg = featured.map(coverImage).find(Boolean) ?? null;
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, all.filter((p) => p.category === c).length]));
  const tagline = (locale === "hi" && s.tagline_hi) || s.tagline;

  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-ink">
        {heroImg && (
          <Image src={heroImg} alt="" fill priority sizes="100vw" className="-z-10 object-cover opacity-45" />
        )}
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-ink/30 via-ink/40 to-ink" />
        <div className="container-x flex min-h-[78vh] flex-col justify-end pb-16 pt-28 sm:pb-24">
          <p className="eyebrow mb-5">{t.hero.eyebrow}</p>
          <h1 className="font-display max-w-3xl text-4xl leading-[1.1] text-white sm:text-6xl">{t.hero.title}</h1>
          {tagline && <p className="mt-5 max-w-xl text-base text-white/75 sm:text-lg">{tagline}</p>}
          <div className="mt-10 max-w-4xl">
            <SearchBar t={t} />
          </div>
        </div>
      </section>

      {/* Featured */}
      <section className="container-x py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">{t.home.featuredSub}</p>
            <h2 className="font-display text-3xl sm:text-4xl">{t.home.featured}</h2>
          </div>
          <Link href="/properties" className="btn-outline">
            {t.home.viewAll} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {featured.length ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => (
              <PropertyCard key={p.id} p={p} t={t} locale={locale} priority={i < 3} />
            ))}
          </div>
        ) : (
          <p className="card p-10 text-center text-slate">{t.home.empty}</p>
        )}
      </section>

      {/* Categories */}
      <section className="bg-white py-20">
        <div className="container-x">
          <h2 className="font-display mb-10 text-3xl sm:text-4xl">{t.home.browseByType}</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((c) => {
              const Icon = CAT_ICON[c];
              return (
                <Link
                  key={c}
                  href={`/properties?category=${c}`}
                  className="group rounded-2xl border border-line bg-paper p-6 transition hover:border-gold hover:bg-gold-soft"
                >
                  <Icon className="h-8 w-8 text-gold" strokeWidth={1.5} />
                  <h3 className="mt-6 text-lg font-semibold">{t.category[c]}</h3>
                  <p className="mt-1 text-sm text-slate">{t.categoryBlurb[c]}</p>
                  <p className="mt-5 flex items-center gap-1 text-sm font-medium text-ink">
                    {t.listing.results(counts[c])}
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Why */}
      <section className="container-x py-20">
        <h2 className="font-display mb-12 max-w-xl text-3xl sm:text-4xl">{t.home.whyTitle}</h2>
        <div className="grid gap-10 md:grid-cols-3">
          {t.home.why.map((w, i) => {
            const Icon = WHY_ICON[i];
            return (
              <div key={w.title} className="border-t-2 border-gold pt-6">
                <Icon className="h-6 w-6 text-gold" strokeWidth={1.5} />
                <h3 className="mt-4 text-lg font-semibold">{w.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate">{w.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CTA */}
      <section className="container-x">
        <div className="relative overflow-hidden rounded-3xl bg-ink px-8 py-14 text-white sm:px-14">
          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-gold/30" />
          <div className="absolute -right-6 -top-6 h-44 w-44 rounded-full border border-gold/20" />
          <h2 className="font-display max-w-xl text-3xl">{t.home.ctaTitle}</h2>
          <p className="mt-3 max-w-xl text-white/70">{t.home.ctaBody}</p>
          <Link href="/contact" className="btn-gold mt-8">
            {t.home.ctaButton} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
