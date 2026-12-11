import Link from "next/link";
import { getDictionary } from "@/lib/i18n/server";

export default async function NotFound() {
  const { t } = await getDictionary();
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <p className="font-display text-7xl text-accent">404</p>
        <h1 className="font-display mt-4 text-3xl">{t.notFound.title}</h1>
        <p className="mt-2 text-slate">{t.notFound.body}</p>
        <Link href="/properties" className="btn-primary mt-8">{t.notFound.back}</Link>
      </div>
    </div>
  );
}
