import Image from "next/image";
import Link from "next/link";
import { BedDouble, Bath, MapPin, Maximize2, ImageOff } from "lucide-react";
import type { Property } from "@/lib/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { coverImage, formatArea, formatINRShort, localized, mainPrice, primaryArea } from "@/lib/format";
import { subTypeLabel } from "@/lib/options";

export function PriceText({ p, t, locale }: { p: Property; t: Dictionary; locale: "en" | "hi" }) {
  const price = mainPrice(p);
  if (p.price_on_request || price == null) return <>{t.property.priceOnRequest}</>;
  return (
    <>
      {formatINRShort(price, locale)}
      {p.deal_type === "rent" && <span className="text-sm font-normal text-slate"> {t.property.perMonth}</span>}
    </>
  );
}

export function StatusRibbon({ p, t }: { p: Property; t: Dictionary }) {
  if (p.status === "available") return null;
  const tone = p.status === "under_negotiation" ? "bg-gold" : "bg-danger";
  return (
    <span className={`absolute right-3 top-3 rounded-full ${tone} px-3 py-1 text-xs font-semibold text-white shadow`}>
      {t.status[p.status]}
    </span>
  );
}

export function PropertyCard({ p, t, locale, priority = false }: { p: Property; t: Dictionary; locale: "en" | "hi"; priority?: boolean }) {
  const img = coverImage(p);
  const { title } = localized(p, locale);
  const area = primaryArea(p);
  const unavailable = p.status === "sold" || p.status === "rented";
  return (
    <Link
      href={`/properties/${p.slug}`}
      className={`group card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-xl ${unavailable ? "opacity-75" : ""}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        {img ? (
          <Image
            src={img}
            alt={title}
            fill
            priority={priority}
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            className="object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="grid h-full place-items-center text-slate">
            <ImageOff className="h-8 w-8" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-sm">{t.deal[p.deal_type]}</span>
          <span className="rounded-full bg-ink/80 px-2.5 py-1 text-xs font-medium text-white backdrop-blur">
            {subTypeLabel(p.category, p.sub_type, locale) ?? t.category[p.category]}
          </span>
        </div>
        <StatusRibbon p={p} t={t} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-5">
        <div className="font-display text-2xl text-ink">
          <PriceText p={p} t={t} locale={locale} />
        </div>
        <h3 className="line-clamp-2 font-medium leading-snug text-ink">{title}</h3>
        {(p.locality || p.city) && (
          <p className="flex items-center gap-1.5 text-sm text-slate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-gold" />
            {[p.locality, p.city].filter(Boolean).join(", ")}
          </p>
        )}
        <div className="mt-auto flex flex-wrap gap-x-4 gap-y-1 border-t border-line pt-3 text-sm text-slate">
          {p.bhk != null && (
            <span className="flex items-center gap-1.5"><BedDouble className="h-4 w-4" /> {p.bhk} {t.property.bhk}</span>
          )}
          {p.bathrooms != null && (
            <span className="flex items-center gap-1.5"><Bath className="h-4 w-4" /> {p.bathrooms}</span>
          )}
          {area != null && (
            <span className="flex items-center gap-1.5"><Maximize2 className="h-4 w-4" /> {formatArea(area, p.area_unit, locale)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
