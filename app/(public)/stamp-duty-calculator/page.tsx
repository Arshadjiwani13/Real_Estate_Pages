import type { Metadata } from "next";
import { getDictionary } from "@/lib/i18n/server";
import { getVisibleRates } from "@/lib/data";
import { StampDutyCalculator } from "@/components/site/StampDutyCalculator";

export const metadata: Metadata = {
  title: "Stamp duty and registration fee calculator – Pune, Yavatmal and Maharashtra",
  description:
    "Estimate stamp duty and registration fee on a flat, plot or shop in Pune, Pimpri-Chinchwad, Yavatmal and other parts of Maharashtra. Compares the agreement value with the Government Ready Reckoner value.",
  alternates: { canonical: "/stamp-duty-calculator" },
};

export default async function StampDutyPage() {
  const [{ t }, rates] = await Promise.all([getDictionary(), getVisibleRates()]);
  const c = t.calc;
  const faq = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: c.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <div className="container-x py-14 lg:py-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }} />
      <p className="eyebrow mb-3">{c.eyebrow}</p>
      <h1 className="font-display max-w-3xl text-4xl sm:text-6xl">{c.title}</h1>
      <p className="mt-4 max-w-2xl text-lg text-slate">{c.sub}</p>
      <div className="mt-10">
        <StampDutyCalculator t={c} rates={rates.map((r) => ({ id: r.id, city: r.city, locality: r.locality, flat: r.flat_rate_sqft ?? null, land: r.land_rate_sqft ?? null }))} />
      </div>
      <section className="mt-16 max-w-3xl">
        <h2 className="font-display text-3xl">{c.faqTitle}</h2>
        <dl className="mt-6 space-y-6">
          {c.faq.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-1.5 leading-relaxed text-slate">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
