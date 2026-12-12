import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/data";
import { CATEGORIES } from "@/lib/options";
import { Logo } from "./Logo";

export async function Footer() {
  const [{ t, locale }, s] = await Promise.all([getDictionary(), getSettings()]);
  const tagline = (locale === "hi" && s.tagline_hi) || s.tagline;
  return (
    <footer className="mt-24 bg-ink text-white/80">
      <div className="container-x grid gap-10 py-14 md:grid-cols-3">
        <div className="space-y-4">
          <Logo name={s.brand_name} light size="lg" />
          {tagline && <p className="max-w-xs text-sm leading-relaxed text-white/60">{tagline}</p>}
        </div>
        <div>
          <h3 className="eyebrow mb-4 !text-[#ef8a74]">{t.footer.explore}</h3>
          <ul className="space-y-2.5 text-sm">
            {CATEGORIES.map((c) => (
              <li key={c}>
                <Link className="hover:text-white" href={`/properties?category=${c}`}>
                  {t.category[c]}
                </Link>
              </li>
            ))}
            <li><Link className="hover:text-white" href="/stamp-duty-calculator">{t.calc.nav}</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow mb-4 !text-[#ef8a74]">{t.footer.reach}</h3>
          <ul className="space-y-3 text-sm">
            {s.phone && (
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-accent" />
                <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="hover:text-white">{s.phone}</a>
              </li>
            )}
            {s.email && (
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-accent" />
                <a href={`mailto:${s.email}`} className="hover:text-white">{s.email}</a>
              </li>
            )}
            {s.office_address && (
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 text-accent" />
                <span>{s.office_address}</span>
              </li>
            )}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-5 text-xs text-white/50 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} {s.brand_name}. {t.footer.rights}</span>
          <span>{t.footer.ownerDirect}</span>
        </div>
      </div>
    </footer>
  );
}
