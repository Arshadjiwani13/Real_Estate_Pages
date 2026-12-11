import Link from "next/link";

/** Roofline J: a roof over a bold J with a lit window. */
export function LogoMark({ className = "h-10 w-10", animate = false }: { className?: string; animate?: boolean }) {
  return (
    <svg viewBox="0 0 100 100" fill="none" className={className} aria-hidden="true">
      <path
        d="M16 44 L50 14 L84 44"
        pathLength={100}
        className={`stroke-accent ${animate ? "logo-roof" : ""}`}
        strokeWidth="9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M64 46 V68 a19 19 0 0 1 -38 0" stroke="currentColor" strokeWidth="11" strokeLinecap="round" />
      <rect x="34" y="42" width="11" height="11" rx="2" className="fill-accent" />
    </svg>
  );
}

export function Logo({ name, light = false, size = "md" }: { name: string; light?: boolean; size?: "md" | "lg" }) {
  const [first, ...rest] = name.trim().split(/\s+/);
  const second = rest.join(" ");
  const lg = size === "lg";
  return (
    <Link href="/" aria-label={name} className={`group inline-flex items-center gap-2.5 ${light ? "text-white" : "text-ink"}`}>
      <LogoMark animate className={`${lg ? "h-12 w-12" : "h-9 w-9"} transition-transform duration-500 group-hover:-translate-y-0.5`} />
      <span className="flex items-center gap-2.5 leading-none" style={{ fontFamily: "var(--font-head)" }}>
        <span className={`${lg ? "text-[1.7rem]" : "text-[1.3rem]"} font-extrabold uppercase tracking-[0.01em]`}>{first}</span>
        {second && (
          <>
            <span className={`${lg ? "h-6" : "h-5"} w-px ${light ? "bg-white/30" : "bg-ink/25"}`} aria-hidden="true" />
            <span className={`${lg ? "text-[0.8rem]" : "text-[0.66rem]"} font-medium uppercase tracking-[0.24em] ${light ? "text-white/70" : "text-slate"}`}>{second}</span>
          </>
        )}
      </span>
    </Link>
  );
}
