"use client";
import { startTransition, useActionState } from "react";
import { CheckCircle2, Loader2, Save } from "lucide-react";
import { saveSettings } from "@/app/admin/actions";
import type { SiteSettings } from "@/lib/types";

function F({ label, name, value, hint, area, full }: { label: string; name: string; value?: string | null; hint?: string; area?: boolean; full?: boolean }) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <label className="label" htmlFor={name}>{label}</label>
      {area ? (
        <textarea id={name} name={name} rows={4} defaultValue={value ?? ""} className="input" />
      ) : (
        <input id={name} name={name} defaultValue={value ?? ""} className="input" />
      )}
      {hint && <p className="mt-1 text-[11px] text-slate">{hint}</p>}
    </div>
  );
}

export function SettingsForm({ s }: { s: SiteSettings }) {
  const [state, action, pending] = useActionState(saveSettings, undefined);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      className="card grid gap-4 p-6 sm:grid-cols-2"
    >
      <F label="Brand name *" name="brand_name" value={s.brand_name} full />
      <F label="Phone" name="phone" value={s.phone} hint="Shown on the call button" />
      <F label="WhatsApp number" name="whatsapp" value={s.whatsapp} hint="10-digit Indian numbers get +91 automatically" />
      <F label="Email" name="email" value={s.email} />
      <F label="Office address" name="office_address" value={s.office_address} />
      <F label="Tagline (English)" name="tagline" value={s.tagline} full />
      <F label="Tagline (Hindi)" name="tagline_hi" value={s.tagline_hi} full />
      <F label="About us (English)" name="about" value={s.about} area full hint="Leave empty to use the default text." />
      <F label="About us (Hindi)" name="about_hi" value={s.about_hi} area full />
      <div className="sm:col-span-2">
        <label className="label" htmlFor="hide_closed_after_days">Hide sold / rented listings after (days)</label>
        <input id="hide_closed_after_days" name="hide_closed_after_days" type="number" min={0} max={3650} defaultValue={s.hide_closed_after_days ?? 30} className="input max-w-40" />
        <p className="mt-1 text-[11px] text-slate">A listing marked Sold or Rented leaves the website this many days later. Enter 0 to keep such listings visible.</p>
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="btn-primary">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save settings
        </button>
        {state?.error && <p className="text-sm text-danger">{state.error}</p>}
        {state?.ok && !pending && <p className="flex items-center gap-1.5 text-sm text-success"><CheckCircle2 className="h-4 w-4" /> {state.message ?? "Saved"}</p>}
      </div>
    </form>
  );
}
