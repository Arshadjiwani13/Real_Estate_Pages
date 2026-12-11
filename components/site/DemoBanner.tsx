import { isDemoMode } from "@/lib/env";

export function DemoBanner({ text }: { text: string }) {
  if (!isDemoMode) return null;
  return <div className="bg-accent-soft px-4 py-2 text-center text-xs font-medium text-ink">{text}</div>;
}
