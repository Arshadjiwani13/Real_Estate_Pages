import Link from "next/link";

export function Logo({ name, light = false }: { name: string; light?: boolean }) {
  const [first, ...rest] = name.split(" ");
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label={name}>
      <span
        className={`grid h-9 w-9 place-items-center rounded-full border ${light ? "border-gold/60 text-gold" : "border-gold text-gold"} font-display text-lg`}
      >
        {first.charAt(0)}
      </span>
      <span className={`font-display text-xl leading-none ${light ? "text-white" : "text-ink"}`}>
        {first}
        {rest.length > 0 && <span className="ml-1 text-gold">{rest.join(" ")}</span>}
      </span>
    </Link>
  );
}
