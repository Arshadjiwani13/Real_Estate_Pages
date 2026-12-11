import { getSettings } from "@/lib/data";
import { SettingsForm } from "@/components/admin/SettingsForm";

export default async function SettingsPage() {
  const s = await getSettings();
  return (
    <div className="max-w-3xl">
      <h1 className="font-display text-3xl">Site settings</h1>
      <p className="mb-6 text-sm text-slate">Brand name and contact details shown across the website.</p>
      <SettingsForm s={s} />
    </div>
  );
}
