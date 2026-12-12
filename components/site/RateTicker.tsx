"use client";
import { useState } from "react";
import { TrendingUp } from "lucide-react";
import type { MarketRate } from "@/lib/types";

export type RateLabels = {
  label: string;
  flat: string;
  land: string;
  perSqft: string;
  yearText: string[]; // parallel to rates
  note: string;
  source: string;
  sample?: string;
};

const inr = (n: number) => "₹" + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
export const IGR_URL = "https://easr.igrmaharashtra.gov.in/eASRCommon.aspx?hDistName=Pune";

export function RateTicker({ rates, labels }: { rates: MarketRate[]; labels: RateLabels }) {
  const [active, setActive] = useState<string | null>(null);
  if (!rates.length) return null;

  // Repeat so the strip always fills the screen, then double it for a seamless loop.
  const reps = Math.max(1, Math.ceil(10 / rates.length));
  const base = Array.from({ length: reps }, (_, r) => rates.map((x, k) => ({ rate: x, k, key: `${r}-${x.id}` }))).flat();
  const loop = [...base.map((x) => ({ ...x, key: "a" + x.key })), ...base.map((x) => ({ ...x, key: "b" + x.key }))];

  return (
    <section aria-label={labels.label} className="relative z-20 border-y border-ink/10 bg-white">
      <div className="flex items-stretch">
        <div className="z-10 flex shrink-0 items-center gap-2 border-r border-ink/10 bg-ink px-4 py-3 text-xs font-semibold text-white sm:px-6">
          <TrendingUp className="h-4 w-4 text-accent" />
          <span className="hidden sm:inline">{labels.label}</span>
          {labels.sample && <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-medium">{labels.sample}</span>}
        </div>
        <div className="min-w-0 flex-1" style={{ overflowX: "clip" }} onMouseLeave={() => setActive(null)}>
          <ul
            className="flex w-max animate-marquee"
            style={{ ["--marquee-duration" as string]: `${base.length * 5}s`, animationPlayState: active ? "paused" : "running" }}
          >
            {loop.map(({ rate: r, k, key }) => {
              const open = active === key;
              const headline = r.flat_rate_sqft ?? r.land_rate_sqft!;
              return (
                <li key={key} className="relative">
                  <button
                    type="button"
                    onMouseEnter={() => setActive(key)}
                    onFocus={() => setActive(key)}
                    onBlur={() => setActive(null)}
                    onClick={() => setActive(open ? null : key)}
                    aria-expanded={open}
                    className={`flex items-baseline gap-2 whitespace-nowrap border-r border-ink/10 px-6 py-3 text-sm transition ${open ? "bg-accent-soft" : "hover:bg-accent-soft"}`}
                  >
                    <span className="font-medium">{r.locality}</span>
                    <span className="font-display text-base text-accent">{inr(headline)}</span>
                    <span className="text-xs text-slate">{labels.perSqft}</span>
                  </button>
                  {open && (
                    <div role="tooltip" className="absolute left-2 top-full z-30 w-64 rounded-2xl border border-line bg-white p-4 text-left shadow-2xl">
                      <p className="text-xs text-slate">{r.city}</p>
                      <p className="font-display text-xl">{r.locality}</p>
                      <dl className="mt-3 space-y-1.5 text-sm">
                        {r.flat_rate_sqft != null && (
                          <div className="flex justify-between"><dt className="text-slate">{labels.flat}</dt><dd className="font-semibold">{inr(r.flat_rate_sqft)} <span className="font-normal text-slate">{labels.perSqft}</span></dd></div>
                        )}
                        {r.land_rate_sqft != null && (
                          <div className="flex justify-between"><dt className="text-slate">{labels.land}</dt><dd className="font-semibold">{inr(r.land_rate_sqft)} <span className="font-normal text-slate">{labels.perSqft}</span></dd></div>
                        )}
                      </dl>
                      <p className="mt-3 border-t border-line pt-2 text-[11px] leading-snug text-slate">
                        {labels.yearText[k]}. {r.zone_ref?.startsWith("Median") ? `${r.zone_ref}. ` : ""}{labels.note}{" "}
                        <a href={IGR_URL} target="_blank" rel="noopener noreferrer" className="underline">{labels.source}</a>
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
