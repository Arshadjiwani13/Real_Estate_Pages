import type { Metadata } from "next";
import { Inter, Bricolage_Grotesque, Noto_Sans_Devanagari } from "next/font/google";
import { getLocale } from "@/lib/i18n/server";
import { getSettings } from "@/lib/data";
import { SITE_URL } from "@/lib/env";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const head = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage", display: "swap" });
const deva = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-noto-deva",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${s.brand_name} — Flats, plots and commercial property in Pune & Yavatmal`, template: `%s · ${s.brand_name}` },
    description: s.tagline ?? "Selected homes, land and commercial spaces in Pune and Yavatmal.",
    openGraph: { siteName: s.brand_name, type: "website", locale: "en_IN" },
    // Ownership codes from Google Search Console / Bing Webmaster Tools, set as environment variables.
    verification: {
      google: process.env.GOOGLE_SITE_VERIFICATION || undefined,
      other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined,
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${inter.variable} ${head.variable} ${deva.variable}`}>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
