"use client";
import { startTransition, useActionState, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { deleteRate, saveRate } from "@/app/admin/actions";
import type { MarketRate } from "@/lib/types";

const inr = (n: number | null) => (n == null ? "—" : "₹" + new Intl.NumberFormat("en-IN").format(n));

function RateForm({ rate, onDone }: { rate?: MarketRate; onDone: () => void }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(async (prev: { ok?: boolean; error?: string } | undefined, fd: FormData) => {
    const res = await saveRate(prev, fd);
    if (res.ok) {
      router.refresh();
      onDone();
    }
    return res;
  }, undefined);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="card grid gap-4 p-5 sm:grid-cols-3"
    >
      {rate && <input type="hidden" name="id" value={rate.id} />}
      <div><label className="label">City *</label><input name="city" required defaultValue={rate?.city ?? "Pune"} className="input" /></div>
      <div><label className="label">Locality *</label><input name="locality" required defaultValue={rate?.locality} placeholder="e.g. Viman Nagar" className="input" /></div>
      <div><label className="label">Rate year *</label><input name="rate_year" required defaultValue={rate?.rate_year ?? "2026-27"} className="input" /></div>
      <div><label className="label">Flat rate (₹ / sq ft)</label><input name="flat_rate_sqft" type="number" min={0} step="any" defaultValue={rate?.flat_rate_sqft ?? ""} className="input" /></div>
      <div><label className="label">Land rate (₹ / sq ft)</label><input name="land_rate_sqft" type="number" min={0} step="any" defaultValue={rate?.land_rate_sqft ?? ""} className="input" /></div>
      <div><label className="label">Zone no. (your reference)</label><input name="zone_ref" defaultValue={rate?.zone_ref ?? ""} className="input" /></div>
      <div><label className="label">Order</label><input name="display_order" type="number" defaultValue={rate?.display_order ?? 0} className="input" /></div>
      <label className="flex items-center gap-2 self-end pb-2.5 text-sm"><input type="checkbox" name="is_visible" defaultChecked={rate?.is_visible ?? true} className="h-4 w-4 accent-[#141414]" /> Show in ticker</label>
      <div className="flex items-center gap-2 self-end sm:justify-end">
        <button type="button" onClick={onDone} className="btn-ghost"><X className="h-4 w-4" /> Cancel</button>
        <button disabled={pending} className="btn-primary">{pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save</button>
      </div>
      <p className="text-[11px] text-slate sm:col-span-3">
        The official statement lists rates per square metre. To convert to per sq ft, divide by 10.764.
        {state?.error && <span className="ml-2 text-sm text-danger">{state.error}</span>}
      </p>
    </form>
  );
}

export function RatesManager({ rates }: { rates: MarketRate[] }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <div className="space-y-4">
      {editing === "new" ? (
        <RateForm onDone={() => setEditing(null)} />
      ) : (
        <button onClick={() => setEditing("new")} className="btn-primary"><Plus className="h-4 w-4" /> Add locality rate</button>
      )}
      {err && <p className="text-sm text-danger">{err}</p>}
      <div className={`card overflow-x-auto ${pending ? "opacity-60" : ""}`}>
        {rates.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate">No rates yet. The ticker is hidden on the website until you add one.</p>
        ) : (
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-mist/60 text-left text-xs uppercase tracking-wide text-slate">
              <tr><th className="px-4 py-3 font-medium">Locality</th><th className="px-3 py-3 font-medium">Flat / sq ft</th><th className="px-3 py-3 font-medium">Land / sq ft</th><th className="px-3 py-3 font-medium">Year</th><th className="px-3 py-3 font-medium">Shown</th><th /></tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rates.map((r) =>
                editing === r.id ? (
                  <tr key={r.id}><td colSpan={6} className="p-3"><RateForm rate={r} onDone={() => setEditing(null)} /></td></tr>
                ) : (
                  <tr key={r.id}>
                    <td className="px-4 py-3"><span className="font-medium">{r.locality}</span> <span className="text-slate">· {r.city}</span></td>
                    <td className="px-3 py-3">{inr(r.flat_rate_sqft)}</td>
                    <td className="px-3 py-3">{inr(r.land_rate_sqft)}</td>
                    <td className="px-3 py-3">{r.rate_year}</td>
                    <td className="px-3 py-3">{r.is_visible ? "Yes" : "Hidden"}</td>
                    <td className="px-3 py-3 text-right">
                      <button className="rounded-md p-2 hover:bg-mist" title="Edit" onClick={() => setEditing(r.id)}><Pencil className="h-4 w-4" /></button>
                      <button
                        className="rounded-md p-2 text-danger hover:bg-danger/10"
                        title="Delete"
                        onClick={() =>
                          confirm(`Delete the rate for ${r.locality}?`) &&
                          start(async () => {
                            const res = await deleteRate(r.id);
                            setErr(res.error ?? null);
                            router.refresh();
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ),
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
