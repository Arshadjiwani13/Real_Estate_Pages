import { whatsappNumber } from "@/lib/format";
import { WhatsAppIcon } from "@/components/property/ContactButtons";

export function waLink(whatsapp: string, text: string) {
  return `https://wa.me/${whatsappNumber(whatsapp)}?text=${encodeURIComponent(text)}`;
}

export function WhatsAppFloat({ whatsapp, text, label }: { whatsapp?: string | null; text: string; label: string }) {
  if (!whatsapp) return null;
  return (
    <a
      href={waLink(whatsapp, text)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      className="group fixed bottom-20 right-4 z-40 flex items-center gap-0 rounded-full bg-[#1fae5b] p-3.5 text-white shadow-xl shadow-black/20 transition-all hover:gap-2 hover:pr-5 sm:right-6 lg:bottom-6"
    >
      <WhatsAppIcon className="h-7 w-7" />
      <span className="max-w-0 overflow-hidden whitespace-nowrap text-sm font-medium transition-all duration-300 group-hover:max-w-xs">{label}</span>
    </a>
  );
}
