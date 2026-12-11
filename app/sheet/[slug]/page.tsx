/* eslint-disable @next/next/no-img-element -- plain images print reliably */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getPublishedBySlug, getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { localized, sortedImages } from "@/lib/format";
import { buildFacts } from "@/lib/facts";
import { AMENITIES, optLabel, subTypeLabel } from "@/lib/options";
import { PriceText } from "@/components/property/PropertyCard";
import { LogoMark } from "@/components/site/Logo";
import { SheetShell } from "@/components/property/SheetShell";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await getPublishedBySlug(slug);
  return { title: p ? p.title : "Not found", robots: { index: false, follow: false } };
}

export default async function SheetPage({ params }: Props) {
  const { slug } = await params;
  const [p, { t, locale }, s] = await Promise.all([getPublishedBySlug(slug), getDictionary(), getSettings()]);
  if (!p) notFound();

  const { title, description } = localized(p, locale);
  const images = sortedImages(p).slice(0, 3);
  const facts = buildFacts(p, t, locale).slice(0, 14);
  const where = [p.locality, p.city].filter(Boolean).join(", ");
  const url = `${SITE_URL}/properties/${p.slug}`;
  const [first, ...rest] = s.brand_name.split(/\s+/);
  const text = (description ?? "").replace(/\s+/g, " ").trim();
  const hasContact = Boolean(s.phone || s.whatsapp || s.email);

  return (
    <SheetShell
      backHref={`/properties/${p.slug}`}
      labels={{ print: t.sheet.print, hideContact: t.sheet.hideContact, back: t.sheet.back, hint: t.sheet.hint }}
      contact={
        hasContact ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-1 rounded-xl bg-ink px-5 py-4 text-sm text-white">
            <span className="font-semibold">{t.sheet.contact}: {s.brand_name}</span>
            {s.phone && <span>{s.phone}</span>}
            {s.whatsapp && s.whatsapp !== s.phone && <span>WhatsApp {s.whatsapp}</span>}
            {s.email && <span>{s.email}</span>}
          </div>
        ) : null
      }
    >
      <header className="flex items-center justify-between border-b-2 border-ink pb-4">
        <div className="flex items-center gap-2.5" style={{ fontFamily: "var(--font-head)" }}>
          <LogoMark className="h-9 w-9 text-ink" />
          <span className="text-xl font-extrabold uppercase">{first}</span>
          {rest.length > 0 && <span className="text-[0.65rem] font-medium uppercase tracking-[0.24em] text-slate">{rest.join(" ")}</span>}
        </div>
        <div className="flex gap-2 text-xs">
          <span className="chip bg-accent-soft">{t.deal[p.deal_type]}</span>
          <span className="chip">{subTypeLabel(p.category, p.sub_type, locale) ?? t.category[p.category]}</span>
          {p.status !== "available" && <span className="chip bg-danger text-white">{t.status[p.status]}</span>}
        </div>
      </header>

      <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl leading-tight">{title}</h1>
          {where && <p className="mt-1 flex items-center gap-1.5 text-sm text-slate"><MapPin className="h-4 w-4 text-accent" /> {where}</p>}
        </div>
        <p className="font-display text-3xl text-accent"><PriceText p={p} t={t} locale={locale} /></p>
      </div>

      {images.length > 0 && (
        <div className={`mt-5 grid gap-2 ${images.length > 1 ? "grid-cols-3" : ""}`}>
          <img src={images[0].url} alt="" className={`h-64 w-full rounded-xl object-cover ${images.length > 1 ? "col-span-2" : ""}`} />
          {images.length > 1 && (
            <div className="grid gap-2">
              {images.slice(1).map((im) => (
                <img key={im.id} src={im.url} alt="" className={`w-full rounded-xl object-cover ${images.length > 2 ? "h-[7.75rem]" : "h-64"}`} />
              ))}
            </div>
          )}
        </div>
      )}

      {facts.length > 0 && (
        <dl className="mt-5 grid grid-cols-2 gap-x-8 text-sm">
          {facts.map((f) => (
            <div key={f.label} className="flex justify-between gap-4 border-b border-line py-1.5">
              <dt className="text-slate">{f.label}</dt>
              <dd className="text-right font-medium">{f.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {p.amenities.length > 0 && (
        <p className="mt-4 text-sm"><span className="font-semibold">{t.property.amenities}: </span>{p.amenities.map((a) => optLabel(AMENITIES, a, locale)).join(" · ")}</p>
      )}

      {text && <p className="mt-3 text-sm leading-relaxed text-ink/85">{text.length > 520 ? `${text.slice(0, 520).trimEnd()}…` : text}</p>}

      <p className="mt-4 text-xs text-slate">{t.sheet.details}: <span className="font-medium text-ink">{url}</span></p>
    </SheetShell>
  );
}
