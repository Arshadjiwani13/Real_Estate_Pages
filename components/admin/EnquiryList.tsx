"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Download, Mail, Phone, Trash2 } from "lucide-react";
import { deleteEnquiry, setEnquiryStatus } from "@/app/admin/actions";
import type { Enquiry, EnquiryStatus } from "@/lib/types";
import { whatsappNumber } from "@/lib/format";
import { WhatsAppIcon } from "@/components/property/ContactButtons";
import { sourceLabel } from "@/lib/channels";

const TONE: Record<EnquiryStatus, string> = { new: "bg-accent text-white", contacted: "bg-success/15 text-success", closed: "bg-mist text-slate" };

function csv(rows: Enquiry[]) {
  const head = ["Date", "Property", "Name", "Broker", "Came from", "Phone", "Email", "Message", "Status"];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((e) => [new Date(e.created_at).toISOString(), e.property_title ?? "General", e.name, e.is_broker ? "Yes" : "", sourceLabel(e.source), e.phone, e.email, e.message, e.status].map(esc).join(","));
  return [head.join(","), ...lines].join("\n");
}

export function EnquiryList({ enquiries }: { enquiries: Enquiry[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [filter, setFilter] = useState<EnquiryStatus | "all">("all");
  const [err, setErr] = useState<string | null>(null);
  const list = useMemo(() => enquiries.filter((e) => filter === "all" || e.status === filter), [enquiries, filter]);

  const run = (fn: () => Promise<{ error?: string }>) =>
    start(async () => {
      setErr(null);
      const r = await fn();
      if (r.error) setErr(r.error);
      router.refresh();
    });

  const byChannel = Object.entries(
    enquiries.reduce<Record<string, number>>((acc, e) => { const k = sourceLabel(e.source); acc[k] = (acc[k] ?? 0) + 1; return acc; }, {}),
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-5">
    {enquiries.length > 0 && (
      <div className="card p-4">
        <p className="label">Enquiries by channel</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {byChannel.map(([k, n]) => <span key={k} className="chip">{k}: <b>{n}</b></span>)}
        </div>
      </div>
    )}
    <div className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-4">
        <div className="flex rounded-full bg-mist p-1 text-xs font-medium">
          {(["all", "new", "contacted", "closed"] as const).map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3 py-1.5 capitalize ${filter === f ? "bg-white shadow-sm" : "text-slate"}`}>
              {f} {f !== "all" && `(${enquiries.filter((e) => e.status === f).length})`}
            </button>
          ))}
        </div>
        <button
          className="btn-outline py-2 text-xs"
          onClick={() => {
            const url = URL.createObjectURL(new Blob([csv(list)], { type: "text/csv" }));
            const a = Object.assign(document.createElement("a"), { href: url, download: `enquiries-${new Date().toISOString().slice(0, 10)}.csv` });
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>
      {err && <p className="bg-danger/10 px-4 py-2 text-sm text-danger">{err}</p>}
      {list.length === 0 ? (
        <p className="p-10 text-center text-sm text-slate">No enquiries here.</p>
      ) : (
        <ul className={`divide-y divide-line ${pending ? "opacity-60" : ""}`}>
          {list.map((e) => (
            <li key={e.id} className="grid gap-3 p-5 md:grid-cols-[1fr_auto]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">{e.name}</span>
                  {e.is_broker && <span className="chip bg-ink text-white">Broker / agent</span>}
                  {e.source && <span className="chip" title="Channel the visitor came from">via {sourceLabel(e.source)}</span>}
                  <span className={`chip ${TONE[e.status]} capitalize`}>{e.status}</span>
                  <span className="text-xs text-slate">{new Date(e.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span>
                </div>
                <p className="mt-0.5 text-xs font-medium text-accent">{e.property_title ?? "General enquiry"}</p>
                {e.message && <p className="mt-2 whitespace-pre-line text-sm text-ink/80">{e.message}</p>}
                <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-slate">
                  <span>{e.phone}</span>
                  {e.email && <span>{e.email}</span>}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-1.5 md:justify-end">
                <a
                  href={`https://wa.me/${whatsappNumber(e.phone)}?text=${encodeURIComponent(`Hi ${e.name}, thank you for your enquiry${e.property_title ? ` about ${e.property_title}` : ""}.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn bg-[#25D366] px-3 py-1.5 text-xs text-white"
                >
                  <WhatsAppIcon className="h-3.5 w-3.5" /> WhatsApp
                </a>
                <a href={`tel:${e.phone.replace(/\s/g, "")}`} className="btn-outline px-3 py-1.5 text-xs"><Phone className="h-3.5 w-3.5" /> Call</a>
                {e.email && <a href={`mailto:${e.email}`} className="btn-outline px-3 py-1.5 text-xs"><Mail className="h-3.5 w-3.5" /> Email</a>}
                <select
                  value={e.status}
                  onChange={(ev) => run(() => setEnquiryStatus(e.id, ev.target.value as EnquiryStatus))}
                  className="rounded-full border border-line bg-white px-3 py-1.5 text-xs"
                >
                  <option value="new">New</option>
                  <option value="contacted">Contacted</option>
                  <option value="closed">Closed</option>
                </select>
                <button onClick={() => confirm("Delete this enquiry?") && run(() => deleteEnquiry(e.id))} className="rounded-full p-2 text-danger hover:bg-danger/10" title="Delete">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
    </div>
  );
}
