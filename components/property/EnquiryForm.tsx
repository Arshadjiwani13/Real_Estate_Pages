"use client";
import { useRef, useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { readSource } from "@/components/site/SourceCapture";

export type EnquiryLabels = {
  name: string;
  phone: string;
  email: string;
  message: string;
  submit: string;
  sending: string;
  success: string;
  error: string;
  privacy: string;
  broker: string;
};

export function EnquiryForm({
  propertyId,
  propertySlug,
  defaultMessage = "",
  labels,
}: {
  propertyId?: string;
  propertySlug?: string;
  defaultMessage?: string;
  labels: EnquiryLabels;
}) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [err, setErr] = useState("");
  const startedAt = useRef(0);

  if (state === "done") {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl bg-accent-soft p-6 text-center">
        <CheckCircle2 className="h-9 w-9 text-success" />
        <p className="font-medium">{labels.success}</p>
      </div>
    );
  }

  return (
    <form
      onFocus={() => { if (!startedAt.current) startedAt.current = Date.now(); }}
      onSubmit={async (e) => {
        e.preventDefault();
        setState("sending");
        setErr("");
        const fd = new FormData(e.currentTarget);
        const body = Object.fromEntries(fd.entries());
        try {
          const res = await fetch("/api/enquiry", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ ...body, property_id: propertyId ?? null, property_slug: propertySlug ?? null, is_broker: fd.get("is_broker") === "on", source: readSource(), started_at: startedAt.current || Date.now() }),
          });
          const json = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(json.error || labels.error);
          setState("done");
        } catch (e) {
          setErr(e instanceof Error ? e.message : labels.error);
          setState("error");
        }
      }}
      className="space-y-3"
    >
      <input name="name" required minLength={2} maxLength={100} placeholder={labels.name} className="input" autoComplete="name" />
      <input name="phone" required type="tel" minLength={7} maxLength={20} placeholder={labels.phone} className="input" autoComplete="tel" />
      <input name="email" type="email" maxLength={200} placeholder={labels.email} className="input" autoComplete="email" />
      <textarea name="message" rows={3} maxLength={2000} placeholder={labels.message} defaultValue={defaultMessage} className="input resize-none" />
      <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink/80">
        <input type="checkbox" name="is_broker" className="h-4 w-4 accent-[#141414]" /> {labels.broker}
      </label>
      {/* Honeypot: hidden from humans */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
      {state === "error" && <p className="text-sm text-danger">{err || labels.error}</p>}
      <button disabled={state === "sending"} className="btn-primary w-full py-3">
        {state === "sending" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {state === "sending" ? labels.sending : labels.submit}
      </button>
      <p className="text-[11px] leading-relaxed text-slate">{labels.privacy}</p>
    </form>
  );
}
