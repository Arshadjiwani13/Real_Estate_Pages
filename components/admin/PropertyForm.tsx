"use client";

import { startTransition, useActionState, useState } from "react";
import { CheckCircle2, Loader2, Plus, Save, X } from "lucide-react";
import { saveProperty } from "@/app/admin/actions";
import type { Category, DealType, Landmark, Property, PropertyPrivate } from "@/lib/types";
import {
  AMENITIES,
  AREA_UNITS,
  CATEGORIES,
  FACING,
  FURNISHING,
  OWNERSHIP,
  POSSESSION,
  SUB_TYPES,
  WATER_SOURCE,
  ZONING,
} from "@/lib/options";

type Opt = { value: string; en: string };

const CAT_LABEL: Record<Category, string> = {
  residential: "Residential",
  commercial: "Commercial",
  plot: "Plot / NA land",
  agricultural: "Agricultural land",
};

function Section({ id, title, hint, children }: { id: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="card scroll-mt-24 p-6">
      <h2 className="text-base font-semibold">{title}</h2>
      {hint && <p className="mt-0.5 text-xs text-slate">{hint}</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

function Field({
  label,
  required,
  full,
  hint,
  children,
}: {
  label: string;
  required?: boolean;
  full?: boolean;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <span className="label">
        {label} {required && <span className="text-danger">*</span>}
      </span>
      {children}
      {hint && <p className="mt-1 text-[11px] text-slate">{hint}</p>}
    </div>
  );
}

function Select({ name, options, value, placeholder = "—" }: { name: string; options: Opt[]; value?: string | null; placeholder?: string }) {
  return (
    <select name={name} defaultValue={value ?? ""} className="input">
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.en}
        </option>
      ))}
    </select>
  );
}

function Num({ name, value, placeholder, step = "any" }: { name: string; value?: number | null; placeholder?: string; step?: string }) {
  return <input name={name} type="number" min={0} step={step} inputMode="decimal" defaultValue={value ?? ""} placeholder={placeholder} className="input" />;
}

function YesNo({ name, value }: { name: string; value?: boolean | null }) {
  return (
    <select name={name} defaultValue={value == null ? "" : value ? "yes" : "no"} className="input">
      <option value="">—</option>
      <option value="yes">Yes</option>
      <option value="no">No</option>
    </select>
  );
}

function Check({ name, label, checked, onChange }: { name: string; label: string; checked?: boolean; onChange?: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        defaultChecked={onChange ? undefined : checked}
        checked={onChange ? checked : undefined}
        onChange={onChange ? (e) => onChange(e.target.checked) : undefined}
        className="h-4 w-4 accent-[#141414]"
      />
      {label}
    </label>
  );
}

export function PropertyForm({ property, priv }: { property?: Property; priv?: PropertyPrivate | null }) {
  const p = property;
  const [state, action, pending] = useActionState(saveProperty, undefined);
  const [category, setCategory] = useState<Category>(p?.category ?? "residential");
  const [deal, setDeal] = useState<DealType>(p?.deal_type ?? "sale");
  const [onRequest, setOnRequest] = useState(p?.price_on_request ?? false);
  const [landmarks, setLandmarks] = useState<(Landmark & { key: number })[]>(
    (p?.landmarks ?? []).map((l, k) => ({ ...l, key: k })),
  );
  const [showHindi, setShowHindi] = useState(!!(p?.title_hi || p?.description_hi));

  const isBuilt = category === "residential" || category === "commercial";
  const isLand = category === "plot" || category === "agricultural";
  const defaultUnit = p?.area_unit ?? (category === "agricultural" ? "acre" : "sqft");

  return (
    <form
      className="space-y-6"
      onSubmit={(e) => {
        // Submit via a transition so React does not auto-reset the form fields after saving.
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      {p && <input type="hidden" name="id" value={p.id} />}

      <Section id="basics" title="Basics" hint="Only fields marked * are needed to save. Everything else is optional and hidden on the site when empty.">
        <Field label="Title" required full>
          <input name="title" required minLength={3} maxLength={150} defaultValue={p?.title} placeholder="e.g. Sunlit 3 BHK Apartment, Viman Nagar" className="input" />
        </Field>
        <Field label="Category" required>
          <select name="category" value={category} onChange={(e) => setCategory(e.target.value as Category)} className="input">
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {CAT_LABEL[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Listing for" required>
          <div className="grid grid-cols-2 gap-2">
            {(["sale", "rent"] as const).map((d) => (
              <label key={d} className={`input flex cursor-pointer items-center justify-center gap-2 ${deal === d ? "border-ink bg-ink text-white" : ""}`}>
                <input type="radio" name="deal_type" value={d} checked={deal === d} onChange={() => setDeal(d)} className="sr-only" />
                {d === "sale" ? "Sale" : "Rent / Lease"}
              </label>
            ))}
          </div>
        </Field>
        <Field label="Property type">
          <Select key={category} name="sub_type" options={SUB_TYPES[category]} value={p?.category === category ? p?.sub_type : undefined} />
        </Field>
        <Field label="Availability status">
          <select name="status" defaultValue={p?.status ?? "available"} className="input">
            <option value="available">Available</option>
            <option value="under_negotiation">Under negotiation</option>
            <option value="sold">Sold</option>
            <option value="rented">Rented out</option>
          </select>
        </Field>
        <Field label="Description" full>
          <textarea name="description" rows={6} defaultValue={p?.description ?? ""} placeholder="Highlights, condition, connectivity, what makes it special…" className="input" />
        </Field>
        <div className="sm:col-span-2">
          <button type="button" onClick={() => setShowHindi((v) => !v)} className="text-sm font-medium text-accent">
            {showHindi ? "− Hide Hindi text" : "+ Add Hindi title & description (optional)"}
          </button>
        </div>
        <div className={`contents ${showHindi ? "" : "[&>*]:hidden"}`}>
          <Field label="Title (Hindi)" full>
            <input name="title_hi" defaultValue={p?.title_hi ?? ""} className="input" lang="hi" />
          </Field>
          <Field label="Description (Hindi)" full hint="If left empty, the English text is shown to Hindi visitors.">
            <textarea name="description_hi" rows={5} defaultValue={p?.description_hi ?? ""} className="input" lang="hi" />
          </Field>
        </div>
      </Section>

      <Section id="price" title="Price" hint="Needed to publish: a price/rent, or tick “Price on request”.">
        {deal === "sale" ? (
          <Field label="Expected price (₹)" hint="Full amount, e.g. 14500000 for ₹1.45 Cr">
            <Num name="price" value={p?.price} placeholder="e.g. 14500000" step="1" />
          </Field>
        ) : (
          <>
            <Field label="Monthly rent (₹)">
              <Num name="monthly_rent" value={p?.monthly_rent} step="1" />
            </Field>
            <Field label="Security deposit (₹)">
              <Num name="security_deposit" value={p?.security_deposit} step="1" />
            </Field>
          </>
        )}
        {isBuilt && (
          <Field label="Maintenance (₹ / month)">
            <Num name="maintenance" value={p?.maintenance} step="1" />
          </Field>
        )}
        <div className="flex flex-wrap items-end gap-6 sm:col-span-2">
          <Check name="price_negotiable" label="Negotiable" checked={p?.price_negotiable} />
          <Check name="price_on_request" label="Price on request (hide price)" checked={onRequest} onChange={setOnRequest} />
        </div>
      </Section>

      <Section id="specs" title="Area & specifications" hint="Needed to publish: at least one area value.">
        <Field label="Area unit">
          <Select key={`unit-${category}`} name="area_unit" options={AREA_UNITS} value={defaultUnit} placeholder="sq ft" />
        </Field>
        {isBuilt && (
          <>
            <Field label="Carpet area">
              <Num name="carpet_area" value={p?.carpet_area} />
            </Field>
            <Field label="Built-up area">
              <Num name="built_up_area" value={p?.built_up_area} />
            </Field>
            <Field label="Super built-up area">
              <Num name="super_built_up_area" value={p?.super_built_up_area} />
            </Field>
          </>
        )}
        <Field label={isLand ? "Land / plot area" : "Plot area (bungalows, sheds)"}>
          <Num name="plot_area" value={p?.plot_area} />
        </Field>

        {category === "residential" && (
          <>
            <Field label="BHK">
              <Num name="bhk" value={p?.bhk} step="1" />
            </Field>
            <Field label="Bathrooms">
              <Num name="bathrooms" value={p?.bathrooms} step="1" />
            </Field>
            <Field label="Balconies">
              <Num name="balconies" value={p?.balconies} step="1" />
            </Field>
          </>
        )}
        {category === "commercial" && (
          <>
            <Field label="Washrooms">
              <Num name="washrooms" value={p?.washrooms} step="1" />
            </Field>
            <Field label="Frontage (ft)">
              <Num name="frontage_ft" value={p?.frontage_ft} />
            </Field>
          </>
        )}
        {isBuilt && (
          <>
            <Field label="Floor no." hint="0 = ground floor">
              <Num name="floor_no" value={p?.floor_no} step="1" />
            </Field>
            <Field label="Total floors">
              <Num name="total_floors" value={p?.total_floors} step="1" />
            </Field>
            <Field label="Facing">
              <Select name="facing" options={FACING} value={p?.facing} />
            </Field>
            <Field label="Furnishing">
              <Select name="furnishing" options={FURNISHING} value={p?.furnishing} />
            </Field>
            <Field label="Covered parking">
              <Num name="covered_parking" value={p?.covered_parking} step="1" />
            </Field>
            <Field label="Open parking">
              <Num name="open_parking" value={p?.open_parking} step="1" />
            </Field>
            <Field label="Property age">
              <input name="property_age" defaultValue={p?.property_age ?? ""} placeholder="e.g. 5–10 years" className="input" />
            </Field>
            <Field label="Possession">
              <Select name="possession" options={POSSESSION} value={p?.possession} />
            </Field>
            <Field label="Available from">
              <input name="available_from" type="date" defaultValue={p?.available_from ?? ""} className="input" />
            </Field>
          </>
        )}
        {isLand && (
          <>
            <Field label="Zoning">
              <Select name="zoning" options={ZONING} value={p?.zoning} />
            </Field>
            <Field label="Approach road width (ft)">
              <Num name="road_width_ft" value={p?.road_width_ft} />
            </Field>
            <Field label="Water source">
              <Select name="water_source" options={WATER_SOURCE} value={p?.water_source} />
            </Field>
            <Field label="Electricity connection">
              <YesNo name="electricity" value={p?.electricity} />
            </Field>
            <Field label="Boundary wall / fencing">
              <YesNo name="boundary_wall" value={p?.boundary_wall} />
            </Field>
            {category === "plot" && (
              <Field label="Corner plot">
                <YesNo name="corner_plot" value={p?.corner_plot} />
              </Field>
            )}
            {category === "agricultural" && (
              <Field label="Soil / crop notes" full>
                <input name="soil_notes" defaultValue={p?.soil_notes ?? ""} placeholder="e.g. Black soil; cotton and soybean" className="input" />
              </Field>
            )}
          </>
        )}
      </Section>

      {isBuilt && (
        <section id="amenities" className="card scroll-mt-24 p-6">
          <h2 className="text-base font-semibold">Amenities</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {AMENITIES.map((a) => (
              <Check key={a.value} name="amenities" label={a.en} checked={p?.amenities?.includes(a.value)} />
            ))}
          </div>
        </section>
      )}

      <Section id="location" title="Location" hint="Needed to publish: city and locality.">
        <Field label="City">
          <input name="city" defaultValue={p?.city ?? ""} placeholder="e.g. Pune" className="input" list="city-list" />
          <datalist id="city-list">
            <option value="Pune" />
            <option value="Yavatmal" />
            <option value="Mumbai" />
            <option value="Nagpur" />
          </datalist>
        </Field>
        <Field label="Locality / area">
          <input name="locality" defaultValue={p?.locality ?? ""} placeholder="e.g. Viman Nagar" className="input" />
        </Field>
        <Field label="Full address" full hint="Shown publicly only if “Show exact location” is ticked.">
          <input name="address" defaultValue={p?.address ?? ""} className="input" />
        </Field>
        <Field label="Pincode">
          <input name="pincode" defaultValue={p?.pincode ?? ""} inputMode="numeric" maxLength={6} className="input" />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Latitude">
            <Num name="latitude" value={p?.latitude} />
          </Field>
          <Field label="Longitude">
            <Num name="longitude" value={p?.longitude} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Check name="show_exact_location" label="Show exact address and map pin publicly (otherwise only locality + approximate map)" checked={p?.show_exact_location} />
          <p className="mt-1 text-[11px] text-slate">Tip: in Google Maps, right-click the property and click the coordinates to copy latitude, longitude.</p>
        </div>
        <div className="sm:col-span-2">
          <span className="label">Nearby landmarks</span>
          <div className="space-y-2">
            {landmarks.map((l) => (
              <div key={l.key} className="flex gap-2">
                <input name="landmark_name" defaultValue={l.name} placeholder="e.g. Pune Airport" className="input" />
                <input name="landmark_distance" defaultValue={l.distance ?? ""} placeholder="3 km" className="input w-32" />
                <button type="button" onClick={() => setLandmarks((ls) => ls.filter((x) => x.key !== l.key))} className="btn-ghost px-2" aria-label="Remove">
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
            <button type="button" onClick={() => setLandmarks((ls) => [...ls, { name: "", key: Date.now() }])} className="btn-outline py-1.5 text-xs">
              <Plus className="h-3.5 w-3.5" /> Add landmark
            </button>
          </div>
        </div>
      </Section>

      <Section id="legal" title="Legal & private" hint="Survey/gat number and private notes are visible only to you, never on the website.">
        <Field label="Ownership">
          <Select name="ownership" options={OWNERSHIP} value={p?.ownership} />
        </Field>
        <Field label="Clear title">
          <YesNo name="clear_title" value={p?.clear_title} />
        </Field>
        <Field label="OC / CC status">
          <input name="oc_cc_status" defaultValue={p?.oc_cc_status ?? ""} placeholder="e.g. OC received" className="input" />
        </Field>
        <Field label="RERA no." hint="Only for RERA-registered projects.">
          <input name="rera_no" defaultValue={p?.rera_no ?? ""} className="input" />
        </Field>
        <Field label="Survey / Gat / CTS no. (private)">
          <input name="survey_no" defaultValue={priv?.survey_no ?? ""} className="input" />
        </Field>
        <Field label="Private notes (private)" full>
          <textarea name="private_notes" rows={3} defaultValue={priv?.private_notes ?? ""} placeholder="Tenant details, documents pending, lowest acceptable price…" className="input" />
        </Field>
      </Section>

      <Section id="video" title="Video">
        <Field label="YouTube video link" full>
          <input name="video_url" type="url" defaultValue={p?.video_url ?? ""} placeholder="https://youtu.be/…" className="input" />
        </Field>
      </Section>

      <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white/95 p-4 shadow-lg backdrop-blur">
        <button disabled={pending} className="btn-primary">
          {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {p ? "Save changes" : "Save draft & add photos"}
        </button>
        {state?.error && <p className="text-sm text-danger">{state.error}</p>}
        {state?.ok && !pending && (
          <p className="flex items-center gap-1.5 text-sm text-success">
            <CheckCircle2 className="h-4 w-4" /> Saved
          </p>
        )}
        {!p && <p className="text-xs text-slate">New listings are saved hidden. Publish once photos are added.</p>}
      </div>
    </form>
  );
}
