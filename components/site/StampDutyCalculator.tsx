"use client";
import { useMemo, useState } from "react";
import type { Dictionary } from "@/lib/i18n/dictionaries";

export type CalcRate = { id: string; city: string; locality: string; flat: number | null; land: number | null };

/** Default percentages by type of area. Shown on screen and editable, because the State revises them. */
const AREAS = {
  metro: { duty: 5, lbt: 1, metro: 1 },
  town: { duty: 5, lbt: 1, metro: 0 },
  village: { duty: 3, lbt: 1, metro: 0 },
} as const;
type AreaKey = keyof typeof AREAS;
const REG_PERCENT = 1;
const REG_CAP = 30000;

const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(Math.round(n));
const toNum = (s: string) => {
  const n = Number(s.replace(/[,\s₹]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
};

export function StampDutyCalculator({ t, rates }: { t: Dictionary["calc"]; rates: CalcRate[] }) {
  const [area, setArea] = useState<AreaKey>("metro");
  const [pct, setPct] = useState<{ duty: number; lbt: number; metro: number }>(AREAS.metro);
  const [woman, setWoman] = useState(false);
  const [agreement, setAgreement] = useState("");
  const [govt, setGovt] = useState("");
  const [rateId, setRateId] = useState("");
  const [kind, setKind] = useState<"flat" | "land">("flat");
  const [sqft, setSqft] = useState("");

  const cities = useMemo(() => [...new Set(rates.map((r) => r.city))], [rates]);
  const picked = rates.find((r) => r.id === rateId);
  const perSqft = picked ? (kind === "flat" ? picked.flat : picked.land) : null;
  const helperValue = perSqft && toNum(sqft) ? perSqft * toNum(sqft) : 0;

  const agreed = toNum(agreement);
  const govtValue = toNum(govt);
  const base = Math.max(agreed, govtValue);
  const concession = woman ? 1 : 0;
  const totalPct = Math.max(0, pct.duty + pct.lbt + pct.metro - concession);
  const duty = (base * totalPct) / 100;
  const reg = Math.min((base * REG_PERCENT) / 100, REG_CAP);

  const pickArea = (k: AreaKey) => { setArea(k); setPct(AREAS[k]); };
  const pctInput = (key: "duty" | "lbt" | "metro", label: string) => (
    <label className="block">
      <span className="label">{label}</span>
      <input type="number" min={0} max={15} step={0.5} value={pct[key]} onChange={(e) => setPct((p) => ({ ...p, [key]: Math.max(0, Number(e.target.value) || 0) }))} className="input" />
    </label>
  );

  return (
    <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
      <div className="space-y-7">
        <fieldset>
          <legend className="label">{t.where}</legend>
          <div className="grid gap-2 sm:grid-cols-3">
            {(Object.keys(AREAS) as AreaKey[]).map((k) => (
              <button key={k} type="button" aria-pressed={area === k} onClick={() => pickArea(k)} className={`rounded-xl border px-4 py-3 text-left text-sm transition ${area === k ? "border-ink bg-ink text-white" : "border-line bg-white hover:border-ink/40"}`}>
                <span className="block font-semibold">{t.areas[k].name}</span>
                <span className={`mt-0.5 block text-xs ${area === k ? "text-white/70" : "text-slate"}`}>{t.areas[k].hint}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">{t.agreement}</span>
            <input inputMode="numeric" value={agreement} onChange={(e) => setAgreement(e.target.value)} placeholder="75,00,000" className="input" />
          </label>
          <label className="block">
            <span className="label">{t.govtValue}</span>
            <input inputMode="numeric" value={govt} onChange={(e) => setGovt(e.target.value)} placeholder={t.optional} className="input" />
          </label>
        </div>

        {rates.length > 0 && (
          <details className="rounded-xl border border-line bg-white p-4">
            <summary className="cursor-pointer text-sm font-medium">{t.helperTitle}</summary>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1.4fr_0.8fr_0.8fr]">
              <label className="block">
                <span className="label">{t.locality}</span>
                <select value={rateId} onChange={(e) => setRateId(e.target.value)} className="input">
                  <option value="">{t.choose}</option>
                  {cities.map((c) => (
                    <optgroup key={c} label={c}>
                      {rates.filter((r) => r.city === c).map((r) => <option key={r.id} value={r.id}>{r.locality}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label">{t.kind}</span>
                <select value={kind} onChange={(e) => setKind(e.target.value as "flat" | "land")} className="input">
                  <option value="flat">{t.flat}</option>
                  <option value="land">{t.land}</option>
                </select>
              </label>
              <label className="block">
                <span className="label">{t.sqft}</span>
                <input inputMode="numeric" value={sqft} onChange={(e) => setSqft(e.target.value)} className="input" />
              </label>
            </div>
            {picked && (
              <p className="mt-3 text-sm text-slate">
                {perSqft ? `${inr(perSqft)} ${t.perSqft}` : t.noRate}
                {helperValue > 0 && (
                  <>
                    {" → "}<b className="text-ink">{inr(helperValue)}</b>{" "}
                    <button type="button" onClick={() => setGovt(String(Math.round(helperValue)))} className="ml-2 underline">{t.use}</button>
                  </>
                )}
              </p>
            )}
            <p className="mt-2 text-xs text-slate">{t.helperNote}</p>
          </details>
        )}

        <label className="flex items-start gap-2.5 text-sm">
          <input type="checkbox" checked={woman} onChange={(e) => setWoman(e.target.checked)} className="mt-1 h-4 w-4 accent-[#141414]" />
          <span>
            <span className="font-medium">{t.woman}</span>
            <span className="block text-xs text-slate">{t.womanHint}</span>
          </span>
        </label>

        <details className="rounded-xl border border-line bg-white p-4">
          <summary className="cursor-pointer text-sm font-medium">{t.adjust}</summary>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {pctInput("duty", t.duty)}
            {pctInput("lbt", t.lbt)}
            {pctInput("metro", t.metro)}
          </div>
        </details>
      </div>

      <aside>
        <div className="rounded-[1.75rem] bg-white p-6 ring-1 ring-ink/10 sm:p-8 lg:sticky lg:top-24" aria-live="polite">
          <p className="label">{t.result}</p>
          <p className="font-display text-5xl text-accent">{inr(duty + reg)}</p>
          <dl className="mt-6 space-y-3 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-slate">{t.base}</dt><dd className="font-medium">{inr(base)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate">{t.stampDuty} ({totalPct}%)</dt><dd className="font-medium">{inr(duty)}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-slate">{t.registration}</dt><dd className="font-medium">{inr(reg)}</dd></div>
            <div className="flex justify-between gap-4 border-t border-line pt-3"><dt className="font-semibold">{t.totalCost}</dt><dd className="font-semibold">{inr(agreed + duty + reg)}</dd></div>
          </dl>
          {govtValue > agreed && agreed > 0 && <p className="mt-4 rounded-lg bg-accent-soft p-3 text-xs text-ink">{t.higherNote}</p>}
          <p className="mt-5 text-xs leading-relaxed text-slate">{t.disclaimer}</p>
        </div>
      </aside>
    </div>
  );
}
