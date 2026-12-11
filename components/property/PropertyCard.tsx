import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BedDouble, Bath, MapPin, Maximize2, ImageOff } from "lucide-react";
import type { Property } from "@/lib/types";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { formatArea, formatINRShort, localized, mainPrice, primaryArea, sortedImages } from "@/lib/format";
import { subTypeLabel } from "@/lib/options";

export function PriceText({ p, t, locale }: { p: Property; t: Dictionary; locale: "en" | "hi" }) {
  const price = mainPrice(p);
  if (p.price_on_request || price == null) return <>{t.property.priceOnRequest}</>;
  return (
    <>
      {formatINRShort(price, locale)}
      {p.deal_type === "rent" && <span className="font-sans text-sm font-normal tracking-normal text-slate"> {t.property.perMonth}</span>}
    </>
  );
}

export function StatusRibbon({ p, t }: { p: Property; t: Dictionary }) {
  if (p.status === "available") return null;
  const tone = p.status === "under_negotiation" ? "bg-ink" : "bg-danger";
  return (
    <span className={`absolute right-3 top-3 rounded-full ${tone} px-3 py-1 text-xs font-semibold text-white shadow`}>
      {t.status[p.status]}
    </span>
  );
}

export function PropertyCard({
  p,
  t,
  locale,
  priority = false,
  index,
  lead = false,
}: {
  p: Property;
  t: Dictionary;
  locale: "en" | "hi";
  priority?: boolean;
  index?: number;
  lead?: boolean;
}) {
  const imgs = sortedImages(p);
  const { title } = localized(p, locale);
  const area = primaryArea(p);
  const unavailable = p.status === "sold" || p.status === "rented";
  return (
    <Link href={`/properties/${p.slug}`} className={`group flex flex-col ${lead ? "h-full" : ""} ${unavailable ? "opacity-70" : ""}`}>
      <div className={`relative overflow-hidden rounded-[1.75rem] bg-mist ${lead ? "aspect-[4/3] lg:aspect-auto lg:min-h-[520px] lg:flex-1" : "aspect-[4/3]"}`}>
        {imgs[0] ? (
          <>
            <Image
              src={imgs[0].url}
              alt={title}
              fill
              priority={priority}
              sizes={lead ? "(min-width: 1024px) 60vw, 100vw" : "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"}
              className="object-cover transition duration-700 group-hover:scale-[1.04]"
            />
            {imgs[1] && (
              <Image src={imgs[1].url} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
            )}
          </>
        ) : (
          <div className="grid h-full place-items-center text-slate"><ImageOff className="h-8 w-8" /></div>
        )}
        <div className="absolute left-3 top-3 flex gap-1.5">
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink shadow-sm">{t.deal[p.deal_type]}</span>
          <span className="rounded-full bg-ink/75 px-3 py-1 text-xs font-medium text-white backdrop-blur">
            {subTypeLabel(p.category, p.sub_type, locale) ?? t.category[p.category]}
          </span>
        </div>
        <StatusRibbon p={p} t={t} />
        <span className="absolute bottom-3 right-3 grid h-11 w-11 translate-y-2 place-items-center rounded-full bg-accent text-white opacity-0 shadow-lg transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
          <ArrowUpRight className="h-5 w-5" />
        </span>
      </div>
      <div className={`flex flex-col gap-1.5 px-1 pt-4 ${lead ? "" : "flex-1"}`}>
        <div className="flex items-baseline justify-between gap-3">
          <div className={`font-display ${lead ? "text-3xl sm:text-4xl" : "text-2xl"}`}>
            <PriceText p={p} t={t} locale={locale} />
          </div>
          {index != null && <span className="font-display text-sm text-slate">{String(index).padStart(2, "0")}</span>}
        </div>
        <h3 className={`line-clamp-2 font-medium leading-snug ${lead ? "text-lg" : ""}`}>{title}</h3>
        {(p.locality || p.city) && (
          <p className="flex items-center gap-1.5 text-sm text-slate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-accent" />
            {[p.locality, p.city].filter(Boolean).join(", ")}
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 border-t border-ink/10 pt-3 text-sm text-slate">
          {p.bhk != null && <span className="flex items-center gap-1.5"><BedDouble className="h-4 w-4" /> {p.bhk} {t.property.bhk}</span>}
          {p.bathrooms != null && <span className="flex items-center gap-1.5"><Bath className="h-4 w-4" /> {p.bathrooms}</span>}
          {area != null && <span className="flex items-center gap-1.5"><Maximize2 className="h-4 w-4" /> {formatArea(area, p.area_unit, locale)}</span>}
        </div>
      </div>
    </Link>
  );
}
