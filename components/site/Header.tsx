import Link from "next/link";
import { Phone } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/data";
import { LangToggle } from "./LangToggle";
import { MobileMenu } from "./MobileMenu";
import { Logo } from "./Logo";

export async function Header() {
  const [{ t, locale }, s] = await Promise.all([getDictionary(), getSettings()]);
  const links = [
    { href: "/properties?deal=sale", label: t.nav.forSale },
    { href: "/properties?deal=rent", label: t.nav.forRent },
    { href: "/properties", label: t.nav.properties },
    { href: "/stamp-duty-calculator", label: t.calc.nav },
    { href: "/about", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-ink/10 bg-paper/90 backdrop-blur-md">
      <div className="container-x relative flex h-[72px] items-center justify-between gap-4">
        <Logo name={s.brand_name} />
        <nav className="hidden items-center gap-7 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="relative text-sm font-medium text-ink/80 transition after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-0 after:bg-accent after:transition-all hover:text-ink hover:after:w-full">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LangToggle locale={locale} label={t.lang.toggle} />
          {s.phone && (
            <a href={`tel:${s.phone.replace(/\s/g, "")}`} className="btn-primary hidden py-2 lg:inline-flex">
              <Phone className="h-4 w-4" /> {s.phone}
            </a>
          )}
          <MobileMenu links={links} />
        </div>
      </div>
    </header>
  );
}
