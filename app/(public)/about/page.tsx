import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getDictionary } from "@/lib/i18n/server";
import { getSettings } from "@/lib/data";

export const metadata: Metadata = { title: "About", description: "About Jiwani Properties: a small, regularly updated selection of homes, land and commercial spaces in Pune and Yavatmal.", alternates: { canonical: "/about" } };

export default async function AboutPage() {
  const [{ t, locale }, s] = await Promise.all([getDictionary(), getSettings()]);
  const body = (locale === "hi" ? s.about_hi || t.about.body : s.about || t.about.body) as string;
  return (
    <div className="container-x max-w-3xl py-20">
      <p className="eyebrow mb-3">{s.brand_name}</p>
      <h1 className="font-display text-5xl sm:text-7xl">{t.about.title}</h1>
      <div className="mt-8 space-y-5 text-lg leading-relaxed text-ink/80">
        {body.split(/\n{2,}/).map((para, i) => <p key={i}>{para}</p>)}
      </div>
      <div className="mt-12 grid gap-8 border-t border-line pt-10 sm:grid-cols-3">
        {t.home.why.map((w) => (
          <div key={w.title}>
            <h3 className="font-semibold">{w.title}</h3>
            <p className="mt-1 text-sm text-slate">{w.body}</p>
          </div>
        ))}
      </div>
      <Link href="/properties" className="btn-primary mt-12">{t.home.viewAll} <ArrowRight className="h-4 w-4" /></Link>
    </div>
  );
}
