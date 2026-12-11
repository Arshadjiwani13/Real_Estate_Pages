"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Languages } from "lucide-react";

export function LangToggle({ locale, label }: { locale: "en" | "hi"; label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      aria-label="Switch language"
      disabled={pending}
      onClick={() => {
        const next = locale === "en" ? "hi" : "en";
        document.cookie = `lang=${next}; path=/; max-age=31536000; samesite=lax`;
        start(() => router.refresh());
      }}
      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink transition hover:border-ink"
    >
      <Languages className="h-3.5 w-3.5" />
      {label}
    </button>
  );
}
