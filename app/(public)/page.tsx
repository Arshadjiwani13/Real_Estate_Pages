import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Building2, FileCheck2, Home, KeyRound, LandPlot, Phone, Sprout, BadgeIndianRupee } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getFeaturedProperties, getPublishedProperties, getSettings, getVisibleRates } from "@/lib/data";
import { isDemoMode } from "@/lib/env";
import { coverImage } from "@/lib/format";
import { CATEGORIES } from "@/lib/options";
import { PropertyCard } from "@/components/property/PropertyCard";
import { SearchBar } from "@/components/site/SearchBar";
import { RateTicker } from "@/components/site/RateTicker";
import { waLink } from "@/components/site/WhatsAppFloat";
import { WhatsAppIcon } from "@/components/property/ContactButtons";
import { LogoMark } from "@/components/site/Logo";

const CAT_ICON = { residential: Home, commercial: Building2, plot: LandPlot, agricultural: Sprout };
const WHY_ICON = [KeyRound, FileCheck2, BadgeIndianRupee];

export default async function HomePage() {
  const [{ t, locale }, featured, all, s, rates] = await Promise.all([
    getDictionary(),
    getFeaturedProperties(5),
    getPublishedProperties(),
    getSettings(),
    getVisibleRates(),
  ]);
  const heroImgs = [...new Set(featured.map(coverImage).filter(Boolean) as string[])].slice(0, 3);
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c, all.filter((p) => p.category === c).length]));
  const catImg = Object.fromEntries(CATEGORIES.map((c) => [c, all.filter((p) => p.category === c).map(coverImage).find(Boolean) ?? null]));
  const cities = new Set(all.map((p) => p.city).filter(Boolean)).size;
  const types = CATEGORIES.filter((c) => counts[c] > 0).length;
  const wa = s.whatsapp ? waLink(s.whatsapp, t.wa.greeting(s.brand_name)) : null;
  const [lead, ...restFeatured] = featured;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="container-x grid items-center gap-10 pb-14 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-6 lg:pb-20 lg:pt-16">
          <div className="relative z-10">
            <p className="eyebrow rise mb-6 flex items-center gap-3"><span className="h-px w-10 bg-accent" />{t.hero.eyebrow}</p>
            <h1 className="font-display rise text-[clamp(2.9rem,7.4vw,6.6rem)] leading-[0.95]" style={{ ["--d" as string]: "0.08s" }}>
              {t.hero.titleLead}{" "}
              <span className="relative inline-block italic text-accent">
                {t.hero.titleAccent}
                <svg viewBox="0 0 300 14" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3 w-full text-accent/40" aria-hidden="true">
                  <path d="M2 9 C 70 1, 150 13, 298 5" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="rise mt-7 max-w-lg text-lg leading-relaxed text-slate" style={{ ["--d" as string]: "0.16s" }}>{t.hero.sub}</p>
            <div className="rise mt-8 flex flex-wrap gap-3" style={{ ["--d" as string]: "0.24s" }}>
              <Link href="/properties" className="btn-primary px-6 py-3.5 text-base">{t.hero.browse} <ArrowRight className="h-4 w-4" /></Link>
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp px-6 py-3.5 text-base">
                  <WhatsAppIcon className="h-5 w-5" /> {t.hero.chat}
                </a>
              )}
            </div>
            <div className="rise mt-10 max-w-2xl" style={{ ["--d" as string]: "0.32s" }}><SearchBar t={t} /></div>
          </div>

          {/* Collage */}
          <div className="rise relative mx-auto aspect-[5/6] w-full max-w-xl lg:max-w-none" style={{ ["--d" as string]: "0.2s" }} aria-hidden="true">
            <div className="absolute right-0 top-0 h-[78%] w-[68%] overflow-hidden rounded-t-[999px] rounded-b-[2rem] bg-sand">
              {heroImgs[0] ? (
                <Image src={heroImgs[0]} alt="" fill priority sizes="(min-width:1024px) 34vw, 70vw" className="object-cover" />
              ) : (
                <div className="grid h-full place-items-center"><LogoMark className="h-40 w-40 text-ink" /></div>
              )}
            </div>
            <div className="absolute bottom-0 left-0 h-[46%] w-[52%] overflow-hidden rounded-[2rem] border-[6px] border-paper bg-accent">
              {heroImgs[1] && <Image src={heroImgs[1]} alt="" fill sizes="(min-width:1024px) 26vw, 52vw" className="object-cover" />}
            </div>
            <div className="absolute bottom-[6%] right-[4%] h-[24%] w-[34%] overflow-hidden rounded-[1.5rem] border-[6px] border-paper bg-ink">
              {heroImgs[2] && <Image src={heroImgs[2]} alt="" fill sizes="20vw" className="object-cover" />}
            </div>
            <div className="absolute left-[6%] top-[10%] h-24 w-24 rounded-full bg-accent/90 sm:h-32 sm:w-32" />
            <div className="absolute left-[19%] top-[4%] h-10 w-10 rounded-full border-2 border-ink" />
            {all.length > 0 && (
              <div className="absolute left-[2%] top-[34%] rounded-2xl bg-white px-5 py-3.5 shadow-xl">
                <p className="font-display text-3xl leading-none">{all.length}</p>
                <p className="mt-1 text-xs text-slate">{t.home.stats.listings}</p>
              </div>
            )}
          </div>
        </div>
        <a href="#featured" className="container-x mb-6 hidden items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] text-slate lg:flex">
          <ArrowDown className="h-4 w-4 animate-bounce" /> {t.home.scroll}
        </a>
      </section>

      <RateTicker
        rates={rates}
        labels={{
          label: t.rates.label,
          flat: t.rates.flat,
          land: t.rates.land,
          perSqft: t.rates.perSqft,
          yearText: rates.map((r) => t.rates.year(r.rate_year)),
          note: t.rates.note,
          source: t.rates.source,
          sample: isDemoMode ? t.rates.sample : undefined,
        }}
      />

      {/* Featured */}
      <section id="featured" className="container-x scroll-mt-24 py-20 lg:py-28">
        <div className="reveal mb-12 flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="eyebrow mb-3">{t.home.featuredSub}</p>
            <h2 className="font-display text-4xl sm:text-6xl">{t.home.featured}</h2>
          </div>
          <Link href="/properties" className="group flex items-center gap-2 border-b-2 border-ink pb-1 text-sm font-semibold">
            {t.home.viewAll} <ArrowUpRight className="h-4 w-4 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </Link>
        </div>
        {lead ? (
          <div className="grid gap-x-8 gap-y-12 lg:grid-cols-12">
            <div className="reveal lg:col-span-7"><PropertyCard p={lead} t={t} locale={locale} priority index={1} lead /></div>
            <div className="grid content-start gap-x-8 gap-y-12 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
              {restFeatured.slice(0, 2).map((p, i) => (
                <div key={p.id} className="reveal"><PropertyCard p={p} t={t} locale={locale} index={i + 2} /></div>
              ))}
            </div>
            {restFeatured.slice(2).map((p, i) => (
              <div key={p.id} className="reveal lg:col-span-6"><PropertyCard p={p} t={t} locale={locale} index={i + 4} /></div>
            ))}
          </div>
        ) : (
          <div className="rounded-[2rem] border border-dashed border-ink/20 p-14 text-center">
            <LogoMark className="mx-auto h-14 w-14 text-ink" />
            <p className="font-display mt-4 text-2xl">{t.home.empty}</p>
            <Link href="/contact" className="btn-primary mt-6">{t.home.ctaButton}</Link>
          </div>
        )}
      </section>

      {/* Browse by type */}
      <section className="bg-ink py-20 text-white lg:py-28">
        <div className="container-x">
          <h2 className="font-display reveal mb-12 text-4xl sm:text-6xl">{t.home.browseByType}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORIES.map((c, i) => {
              const Icon = CAT_ICON[c];
              const img = catImg[c];
              return (
                <Link key={c} href={`/properties?category=${c}`} className="reveal group relative flex aspect-[3/4] flex-col justify-between overflow-hidden rounded-[1.75rem] bg-white/5 p-6 ring-1 ring-white/10 transition hover:ring-accent">
                  {img && <Image src={img} alt="" fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover opacity-55 transition duration-700 group-hover:scale-105 group-hover:opacity-40" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
                  <div className="relative flex items-start justify-between">
                    <span className="font-display text-sm text-white/60">{String(i + 1).padStart(2, "0")}</span>
                    <span className="grid h-11 w-11 place-items-center rounded-full bg-white/10 backdrop-blur transition group-hover:bg-accent"><Icon className="h-5 w-5" strokeWidth={1.5} /></span>
                  </div>
                  <div className="relative">
                    <h3 className="font-display text-3xl leading-tight">{t.category[c]}</h3>
                    <p className="mt-1 text-sm text-white/60">{t.categoryBlurb[c]}</p>
                    <p className="mt-4 flex items-center gap-1.5 text-sm font-medium">
                      {t.listing.results(counts[c])} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Numbers */}
      {all.length > 0 && (
        <section className="border-b border-ink/10">
          <div className="container-x grid grid-cols-3 divide-x divide-ink/10">
            {[[all.length, t.home.stats.listings], [cities, t.home.stats.cities], [types, t.home.stats.types]].map(([n, label]) => (
              <div key={label} className="reveal px-2 py-12 text-center sm:py-16">
                <p className="font-display text-5xl text-accent sm:text-7xl">{n}</p>
                <p className="mt-2 text-xs font-medium uppercase tracking-[0.18em] text-slate sm:text-sm">{label}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* How it works */}
      <section className="container-x py-20 lg:py-28">
        <h2 className="font-display reveal mb-14 max-w-3xl text-4xl sm:text-6xl">{t.home.howTitle}</h2>
        <ol className="grid gap-10 md:grid-cols-3">
          {t.home.how.map((h, i) => (
            <li key={h.title} className="reveal border-t-2 border-ink pt-6">
              <span className="font-display text-6xl italic text-accent">{i + 1}</span>
              <h3 className="mt-4 text-xl font-semibold">{h.title}</h3>
              <p className="mt-2 leading-relaxed text-slate">{h.body}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Why */}
      <section className="bg-accent-soft py-20 lg:py-24">
        <div className="container-x grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
          <h2 className="font-display reveal text-4xl sm:text-5xl">{t.home.whyTitle}</h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {t.home.why.map((w, i) => {
              const Icon = WHY_ICON[i];
              return (
                <div key={w.title} className="reveal">
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-accent text-white"><Icon className="h-5 w-5" strokeWidth={1.75} /></span>
                  <h3 className="mt-5 text-lg font-semibold">{w.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink/70">{w.body}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Closing */}
      <section className="container-x pt-20 lg:pt-28">
        <div className="reveal relative overflow-hidden rounded-[2.5rem] bg-ink px-7 py-16 text-white sm:px-16 sm:py-24">
          <div className="absolute -right-16 -top-24 h-80 w-80 rounded-full bg-accent" />
          <div className="absolute -bottom-20 right-40 hidden h-44 w-44 rounded-full border-2 border-white/20 sm:block" />
          <div className="relative max-w-2xl">
            <h2 className="font-display text-4xl leading-[1.05] sm:text-6xl">{t.home.closingTitle}</h2>
            <p className="mt-5 text-lg text-white/70">{t.home.closingBody}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer" className="btn-whatsapp px-6 py-3.5 text-base"><WhatsAppIcon className="h-5 w-5" /> {t.hero.chat}</a>
              )}
              {s.phone && (
                <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="btn bg-white px-6 py-3.5 text-base text-ink hover:bg-accent-soft"><Phone className="h-4 w-4" /> {s.phone}</a>
              )}
              <Link href="/contact" className="btn border border-white/30 px-6 py-3.5 text-base text-white hover:bg-white hover:text-ink">{t.home.ctaButton} <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
