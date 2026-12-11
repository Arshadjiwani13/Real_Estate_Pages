import { Search } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { CATEGORIES } from "@/lib/options";

export function SearchBar({ t }: { t: Dictionary }) {
  return (
    <form action="/properties" className="grid gap-1.5 rounded-3xl border border-ink/10 bg-white p-2 shadow-[var(--shadow-card)] sm:grid-cols-[1fr_auto_auto_auto] sm:rounded-full">
      <input name="q" placeholder={t.hero.searchPlaceholder} className="rounded-full px-4 py-3 text-sm outline-none placeholder:text-slate" />
      <select name="category" defaultValue="" aria-label={t.listing.category} className="rounded-full bg-mist px-4 py-3 text-sm outline-none">
        <option value="">{t.hero.anyCategory}</option>
        {CATEGORIES.map((c) => <option key={c} value={c}>{t.category[c]}</option>)}
      </select>
      <select name="deal" defaultValue="" aria-label={t.listing.deal} className="rounded-full bg-mist px-4 py-3 text-sm outline-none">
        <option value="">{t.hero.anyDeal}</option>
        <option value="sale">{t.deal.sale}</option>
        <option value="rent">{t.deal.rent}</option>
      </select>
      <button className="btn-primary py-3"><Search className="h-4 w-4" /> {t.hero.search}</button>
    </form>
  );
}
