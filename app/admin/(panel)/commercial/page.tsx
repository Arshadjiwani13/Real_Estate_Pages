import { IGR_LOCALITIES } from "@/lib/igr/localities";
import { CommercialSearch } from "@/components/admin/CommercialSearch";

export const maxDuration = 60;

export default function CommercialPage() {
  return (
    <div>
      <h1 className="font-display text-3xl">Commercial search</h1>
      <p className="mb-6 max-w-3xl text-sm text-slate">
        Offices and shops for sale and rent in one Pune locality, found through web search across property portals (99acres, MagicBricks, Housing.com, NoBroker,
        Square Yards, Quikr, Sulekha and others). Each listing links to its page. Figures are per sq ft, with outliers and small samples clearly marked. Facebook,
        WhatsApp and society apps cannot be searched; add such listings by hand below.
      </p>
      <CommercialSearch localities={IGR_LOCALITIES.map((l) => l.name)} configured={!!process.env.BRAVE_SEARCH_API_KEY} />
    </div>
  );
}
