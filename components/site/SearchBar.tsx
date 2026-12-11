import { Search } from "lucide-react";
import type { Dictionary } from "@/lib/i18n/dictionaries";
import { CATEGORIES } from "@/lib/options";

export function SearchBar({ t }: { t: Dictionary }) {
  return (
    <form action="/properties" className="grid gap-2 rounded-2xl bg-white p-2 shadow-2xl sm:grid-cols-[1fr_auto_auto_auto] sm:rounded-full">
      <input name="q" placeholder={t.hero.searchPlaceholder} className="rounded-full px-4 py-3 text-sm text-ink outline-none placeholder:text-slate" />
      <select name="category" defaultValue="" className="rounded-full bg-mist/60 px-4 py-3 text-sm text-ink outline-none">
        <option value="">{t.hero.anyCategory}</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>{t.category[c]}</option>
        ))}
      </select>
      <select name="deal" defaultValue="" className="rounded-full bg-mist/60 px-4 py-3 text-sm text-ink outline-none">
        <option value="">{t.hero.anyDeal}</option>
        <option value="sale">{t.deal.sale}</option>
        <option value="rent">{t.deal.rent}</option>
      </select>
      <button className="btn-gold py-3">
        <Search className="h-4 w-4" /> {t.hero.search}
      </button>
    </form>
  );
}
