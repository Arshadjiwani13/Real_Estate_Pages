import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BedDouble, Bath, Check, Download, FileImage, FileText, MapPin, Maximize2, Navigation } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getPublishedBySlug, getPublishedProperties, getSettings, getSharedDocs, getVisibleRates } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { seoDescription, seoTitle } from "@/lib/seo";
import { coverImage, formatArea, formatINR, localized, mainPrice, pricePerSqft, primaryArea, shareLines, sortedImages } from "@/lib/format";
import { buildFacts, mapEmbed, showsExact, youtubeEmbed } from "@/lib/facts";
import { directionsUrl, googleEarthUrl, googleMapsUrl } from "@/lib/geo";
import { AMENITIES, optLabel, subTypeLabel } from "@/lib/options";
import { Gallery } from "@/components/property/Gallery";
import { EnquiryForm } from "@/components/property/EnquiryForm";
import { ContactButtons, WhatsAppIcon } from "@/components/property/ContactButtons";
import { ShareButton } from "@/components/property/ShareButton";
import { PriceText, PropertyCard } from "@/components/property/PropertyCard";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublishedBySlug(slug);
  if (!p) return { title: "Not found" };
  const img = coverImage(p);
  const description = seoDescription(p);
  const title = seoTitle(p);
  return {
    title,
    description,
    alternates: { canonical: `/properties/${p.slug}` },
    // Link-only listings must never reach search engines.
    robots: p.is_unlisted ? { index: false, follow: false } : undefined,
    openGraph: { title, description, url: `/properties/${p.slug}`, images: img ? [{ url: img }] : undefined, type: "article" },
  };
}

export default async function PropertyPage({ params }: Props) {
  const { slug } = await params;
  const [p, { t, locale }, s, all, rates] = await Promise.all([getPublishedBySlug(slug), getDictionary(), getSettings(), getPublishedProperties(), getVisibleRates()]);
  if (!p) notFound();

  const { title, description } = localized(p, locale);
  const images = sortedImages(p);
  const facts = buildFacts(p, t, locale);
  const area = primaryArea(p);
  const ppsf = pricePerSqft(p);
  const map = mapEmbed(p);
  const exact = showsExact(p);
  const docs = p.is_unlisted ? await getSharedDocs(p.id) : [];
  const video = youtubeEmbed(p.video_url);
  const url = `${SITE_URL}/properties/${p.slug}`;
  const where = [p.locality, p.city].filter(Boolean).join(", ");
  const similar = all
    .filter((x) => x.id !== p.id && x.category === p.category && x.status === "available")
    .slice(0, 3);
  const price = mainPrice(p);
  const govt = rates.find((r) => r.locality.toLowerCase() === (p.locality ?? "").toLowerCase() && r.city.toLowerCase() === (p.city ?? "").toLowerCase());
  const govtRate = govt ? (p.category === "plot" || p.category === "agricultural" ? govt.land_rate_sqft : govt.flat_rate_sqft) ?? govt.flat_rate_sqft ?? govt.land_rate_sqft : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    url,
    image: images.map((i) => i.url),
    description: p.description ?? undefined,
    datePosted: p.created_at,
    ...(price && !p.price_on_request
      ? { offers: { "@type": "Offer", price, priceCurrency: "INR", availability: p.status === "available" ? "https://schema.org/InStock" : "https://schema.org/SoldOut" } }
      : {}),
    ...(where ? { contentLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: p.locality, addressRegion: p.city, addressCountry: "IN" } } } : {}),
  };

  const crumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: s.brand_name, item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Properties", item: `${SITE_URL}/properties` },
      { "@type": "ListItem", position: 3, name: p.title, item: url },
    ],
  };

  return (
    <article className="container-x py-8 lg:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      {!p.is_unlisted && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, "\\u003c") }} />}
      <Link href="/properties" className="mb-5 inline-flex items-center gap-1.5 text-sm text-slate hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {t.property.backToList}
      </Link>

      <Gallery images={images} title={title} photosLabel={t.property.photos(images.length)} />

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0">
          {/* Title block */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-3 flex flex-wrap gap-2">
                <span className="chip bg-accent-soft">{t.deal[p.deal_type]}</span>
                <span className="chip">{subTypeLabel(p.category, p.sub_type, locale) ?? t.category[p.category]}</span>
                {p.status !== "available" && <span className="chip bg-danger text-white">{t.status[p.status]}</span>}
              </div>
              <h1 className="font-display text-4xl leading-[1.05] sm:text-6xl">{title}</h1>
              {where && (
                <p className="mt-2 flex items-center gap-1.5 text-slate">
                  <MapPin className="h-4 w-4 text-accent" />
                  {p.show_exact_location && p.address ? `${p.address}, ${where}` : where}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(t.property.shareText(title, shareLines(p, t, locale), url))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-whatsapp py-2"
              >
                <WhatsAppIcon className="h-4 w-4" /> {t.property.whatsappShare}
              </a>
              <Link href={`/sheet/${p.slug}`} target="_blank" className="btn-outline py-2"><FileText className="h-4 w-4" /> {t.property.sheet}</Link>
              <ShareButton title={title} label={t.property.share} copiedLabel={t.property.copied} />
            </div>
          </div>

          {/* Key facts strip */}
          <div className="mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-[1.5rem] border border-ink/10 bg-ink/10 sm:grid-cols-4">
            <div className="bg-white p-4">
              <p className="label">{p.deal_type === "rent" ? t.deal.rent : t.deal.sale}</p>
              <p className="font-display text-2xl"><PriceText p={p} t={t} locale={locale} /></p>
              {p.price_negotiable && <p className="text-xs text-success">{t.property.negotiable}</p>}
            </div>
            {area != null && (
              <div className="bg-white p-4">
                <p className="label">{t.property.area}</p>
                <p className="flex items-center gap-1.5 text-lg font-semibold"><Maximize2 className="h-4 w-4 text-accent" /> {formatArea(area, p.area_unit, locale)}</p>
                {ppsf && <p className="text-xs text-slate">{formatINR(ppsf)} / sq ft</p>}
              </div>
            )}
            {p.bhk != null && (
              <div className="bg-white p-4">
                <p className="label">{t.property.beds}</p>
                <p className="flex items-center gap-1.5 text-lg font-semibold"><BedDouble className="h-4 w-4 text-accent" /> {p.bhk} BHK</p>
              </div>
            )}
            {p.bathrooms != null && (
              <div className="bg-white p-4">
                <p className="label">{t.property.baths}</p>
                <p className="flex items-center gap-1.5 text-lg font-semibold"><Bath className="h-4 w-4 text-accent" /> {p.bathrooms}</p>
              </div>
            )}
          </div>

          {(p.security_deposit || p.maintenance) && (
            <div className="mt-4 flex flex-wrap gap-x-8 gap-y-1 text-sm text-slate">
              {p.security_deposit ? <span>{t.property.deposit}: <b className="text-ink">{formatINR(p.security_deposit)}</b></span> : null}
              {p.maintenance ? <span>{t.property.maintenance}: <b className="text-ink">{formatINR(p.maintenance)}</b> {t.property.perMonth}</span> : null}
            </div>
          )}

          {govt && govtRate != null && (
            <p className="mt-4 rounded-xl bg-accent-soft px-4 py-3 text-sm">
              <span className="font-medium">{t.rates.inLocality(govt.locality)}:</span> {formatINR(govtRate)} {t.rates.perSqft}
              <span className="text-slate"> · {t.rates.year(govt.rate_year)}. {t.rates.note}</span>
            </p>
          )}

          {description && (
            <section className="mt-12">
              <h2 className="font-display mb-5 text-3xl">{t.property.description}</h2>
              <div className="space-y-4 leading-relaxed text-ink/85">
                {description.split(/\n{2,}/).map((para, i) => <p key={i} className="whitespace-pre-line">{para}</p>)}
              </div>
            </section>
          )}

          {facts.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display mb-5 text-3xl">{t.property.overview}</h2>
              <dl className="grid overflow-hidden rounded-2xl border border-line bg-white sm:grid-cols-2">
                {facts.map((f) => (
                  <div key={f.label} className="flex justify-between gap-4 border-b border-line px-5 py-3.5 text-sm sm:[&:nth-last-child(-n+2)]:border-b-0 last:border-b-0">
                    <dt className="text-slate">{f.label}</dt>
                    <dd className="text-right font-medium">{f.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}

          {p.amenities.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display mb-5 text-3xl">{t.property.amenities}</h2>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {p.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-2 text-sm">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-accent-soft"><Check className="h-3.5 w-3.5 text-accent" /></span>
                    {optLabel(AMENITIES, a, locale)}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {video && (
            <section className="mt-12">
              <h2 className="font-display mb-5 text-3xl">{t.property.video}</h2>
              <div className="aspect-video overflow-hidden rounded-2xl bg-mist">
                <iframe src={video} title={t.property.video} className="h-full w-full" allow="encrypted-media; picture-in-picture" allowFullScreen loading="lazy" />
              </div>
            </section>
          )}

          {(map || p.landmarks.length > 0) && (
            <section className="mt-12">
              <h2 className="font-display mb-5 text-3xl">{t.property.location}</h2>
              {map && (
                <div className="aspect-[16/9] overflow-hidden rounded-2xl border border-line bg-mist">
                  <iframe src={map} title={t.property.location} className="h-full w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                </div>
              )}

          {docs.length > 0 && (
            <section className="mt-12">
              <h2 className="font-display mb-2 text-3xl">{t.property.landRecords}</h2>
              <p className="mb-5 text-sm text-slate">{t.property.landRecordsNote}</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {docs.map((d) => (
                  <li key={d.id}>
                    <a href={`/doc/${d.id}`} target="_blank" rel="noopener noreferrer nofollow" className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm hover:border-ink/40">
                      <span className="flex min-w-0 items-center gap-2"><FileText className="h-4 w-4 shrink-0 text-accent" /> <span className="truncate">{d.label || d.kind}</span></span>
                      <span className="chip shrink-0">{d.kind}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <a href="https://bhulekh.mahabhumi.gov.in/" target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-xs underline">{t.property.verify712}</a>
            </section>
          )}
              {!exact && map && <p className="mt-2 text-xs text-slate">{t.property.approxLocation}</p>}
              {exact && (
                <div className="mt-3 flex flex-wrap gap-2 text-sm">
                  <a href={googleMapsUrl(p.latitude!, p.longitude!)} target="_blank" rel="noopener noreferrer" className="btn-outline py-2"><MapPin className="h-4 w-4" /> {t.property.openMaps}</a>
                  <a href={directionsUrl(p.latitude!, p.longitude!)} target="_blank" rel="noopener noreferrer" className="btn-outline py-2"><Navigation className="h-4 w-4" /> {t.property.directions}</a>
                  <a href={googleEarthUrl(p.latitude!, p.longitude!)} target="_blank" rel="noopener noreferrer" className="btn-outline py-2"><Maximize2 className="h-4 w-4" /> {t.property.openEarth}</a>
                </div>
              )}
              {p.landmarks.length > 0 && (
                <div className="mt-6">
                  <h3 className="label">{t.property.nearby}</h3>
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {p.landmarks.map((l) => (
                      <li key={l.name} className="flex items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm">
                        <span className="flex items-center gap-2"><Navigation className="h-3.5 w-3.5 text-accent" /> {l.name}</span>
                        {l.distance && <span className="text-slate">{l.distance}</span>}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          )}

          {(p.floor_plan_url || p.brochure_url) && (
            <section className="mt-12">
              <h2 className="font-display mb-5 text-3xl">{t.property.documents}</h2>
              <div className="flex flex-wrap gap-3">
                {p.floor_plan_url && (
                  <a href={p.floor_plan_url} target="_blank" rel="noopener noreferrer" className="btn-outline"><FileImage className="h-4 w-4" /> {t.property.floorPlan}</a>
                )}
                {p.brochure_url && (
                  <a href={p.brochure_url} target="_blank" rel="noopener noreferrer" className="btn-outline"><Download className="h-4 w-4" /> {t.property.brochure}</a>
                )}
              </div>
            </section>
          )}
        </div>

        {/* Sticky enquiry card */}
        <aside>
          <div id="enquire" className="sticky top-24 scroll-mt-24 rounded-[1.75rem] border border-ink/10 bg-white p-6 shadow-[var(--shadow-card)]">
            <h2 className="font-display text-xl">{t.enquiry.title}</h2>
            <p className="mb-5 mt-1 text-sm text-slate">{t.enquiry.subtitle}</p>
            <EnquiryForm
              propertyId={p.id}
              propertySlug={p.slug}
              defaultMessage={t.enquiry.defaultMessage(title)}
              labels={{
                name: t.enquiry.name, phone: t.enquiry.phone, email: t.enquiry.email, message: t.enquiry.message,
                submit: t.enquiry.submit, sending: t.enquiry.sending, success: t.enquiry.success, error: t.enquiry.error, privacy: t.enquiry.privacy, broker: t.enquiry.broker,
              }}
            />
            {(s.phone || s.whatsapp) && (
              <>
                <p className="my-4 text-center text-xs uppercase tracking-wider text-slate">{t.enquiry.or}</p>
                <ContactButtons
                  phone={s.phone}
                  whatsapp={s.whatsapp}
                  whatsappText={t.enquiry.whatsappText(p.title, url)}
                  labels={{ whatsapp: t.enquiry.whatsapp, call: t.enquiry.call }}
                />
              </>
            )}
          </div>
        </aside>
      </div>

      {/* Mobile action bar */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="min-w-0 flex-1">
          <p className="font-display truncate text-lg leading-tight"><PriceText p={p} t={t} locale={locale} /></p>
          <p className="truncate text-xs text-slate">{where}</p>
        </div>
        <a href="#enquire" className="btn-primary px-4">{t.enquiry.submit}</a>
      </div>
      <div className="h-16 lg:hidden" />

      {similar.length > 0 && (
        <section className="mt-20">
          <h2 className="font-display mb-10 text-4xl sm:text-5xl">{t.property.similar}</h2>
          <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((x) => <PropertyCard key={x.id} p={x} t={t} locale={locale} />)}
          </div>
        </section>
      )}
    </article>
  );
}
