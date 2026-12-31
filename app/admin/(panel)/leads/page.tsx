import { adminListLeads, adminListProperties, getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import { buildReplies } from "@/lib/posts";
import { defaultQueries, searchConfigured } from "@/lib/leads/search";
import { LeadMonitor } from "@/components/admin/LeadMonitor";

export const maxDuration = 60;

export default async function LeadsPage() {
  const [{ leads, missing }, props, s] = await Promise.all([adminListLeads(), adminListProperties(), getSettings()]);
  const live = props.filter((p) => p.is_published && (p.status === "available" || p.status === "under_negotiation"));
  const replies = live.map((p) => ({ id: p.id, title: p.title, ...buildReplies(p, SITE_URL, s.brand_name) }));
  return (
    <div>
      <h1 className="font-display text-3xl">Leads</h1>
      <p className="mb-6 max-w-3xl text-sm text-slate">
        Public web posts from people asking for a property like yours. Search results are shown, not saved; only posts you press Keep on are saved (link and title). No names or numbers are
        collected, and nothing is posted. Open a post, decide whether to respond, and reply from your own account. Posts inside Facebook groups and WhatsApp groups are not visible to search, so
        keep an eye on those yourself.
      </p>
      <LeadMonitor leads={leads} missing={missing} queries={s.lead_queries ?? []} suggested={defaultQueries(live)} replies={replies} configured={searchConfigured()} />
    </div>
  );
}
