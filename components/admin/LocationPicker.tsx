"use client";
import { useState } from "react";
import { Crosshair, ExternalLink, Loader2, MapPin } from "lucide-react";
import { resolveMapLink } from "@/app/admin/actions";
import { googleEarthUrl, googleMapsUrl, parseCoords, satelliteEmbed } from "@/lib/geo";

/** Latitude / longitude fields with a box that reads a pasted Google Maps or Earth link, plus a satellite preview. */
export function LocationPicker({ lat: lat0, lng: lng0 }: { lat?: number | null; lng?: number | null }) {
  const [lat, setLat] = useState(lat0 != null ? String(lat0) : "");
  const [lng, setLng] = useState(lng0 != null ? String(lng0) : "");
  const [paste, setPaste] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok?: string; error?: string } | null>(null);
  const la = Number(lat), ln = Number(lng);
  const valid = lat !== "" && lng !== "" && Number.isFinite(la) && Number.isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180;

  async function read() {
    setMsg(null);
    let c = parseCoords(paste);
    if (!c && /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl)\//i.test(paste.trim())) {
      setBusy(true);
      const r = await resolveMapLink(paste.trim()).catch(() => ({ error: "Could not open the link." }));
      setBusy(false);
      if ("lat" in r && r.lat != null && r.lng != null) c = { lat: r.lat, lng: r.lng };
      else return setMsg({ error: ("error" in r && r.error) || "No location found in that link." });
    }
    if (!c) return setMsg({ error: "No coordinates found. In Google Maps, drop a pin on the plot, then copy the coordinates or use Share → Copy link." });
    setLat(String(c.lat));
    setLng(String(c.lng));
    setPaste("");
    setMsg({ ok: `Location set: ${c.lat}, ${c.lng}. Check the satellite preview, then save.` });
  }

  function here() {
    if (!navigator.geolocation) return setMsg({ error: "This device cannot share its location." });
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setBusy(false); setLat(p.coords.latitude.toFixed(6)); setLng(p.coords.longitude.toFixed(6)); setMsg({ ok: `Set from this phone's GPS (accuracy about ${Math.round(p.coords.accuracy)} m). Save to keep it.` }); },
      () => { setBusy(false); setMsg({ error: "Location permission was refused." }); },
      { enableHighAccuracy: true, timeout: 20000 },
    );
  }

  return (
    <div className="space-y-3 sm:col-span-2">
      <span className="label">Exact location of the plot / property</span>
      <div className="flex flex-wrap gap-2">
        <input value={paste} onChange={(e) => setPaste(e.target.value)} placeholder="Paste a Google Maps / Google Earth link, or coordinates like 20.3893, 78.1306" className="input min-w-0 flex-1" />
        <button type="button" onClick={read} disabled={busy || !paste.trim()} className="btn-outline">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <MapPin className="h-4 w-4" />} Read location</button>
        <button type="button" onClick={here} disabled={busy} className="btn-ghost" title="Use when standing on the plot"><Crosshair className="h-4 w-4" /> I am at the plot</button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label><span className="label">Latitude</span><input name="latitude" value={lat} onChange={(e) => setLat(e.target.value)} inputMode="decimal" className="input" /></label>
        <label><span className="label">Longitude</span><input name="longitude" value={lng} onChange={(e) => setLng(e.target.value)} inputMode="decimal" className="input" /></label>
      </div>
      {msg?.ok && <p className="text-xs text-success">{msg.ok}</p>}
      {msg?.error && <p className="text-xs text-danger">{msg.error}</p>}
      {valid && (
        <div className="space-y-2">
          <div className="aspect-[16/9] overflow-hidden rounded-xl border border-line bg-mist">
            <iframe src={satelliteEmbed(la, ln)} title="Satellite preview" className="h-full w-full" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            <a href={googleMapsUrl(la, ln)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline"><ExternalLink className="h-3 w-3" /> Google Maps</a>
            <a href={googleEarthUrl(la, ln)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline"><ExternalLink className="h-3 w-3" /> Google Earth</a>
            <a href="https://mahabhunakasha.mahabhumi.gov.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline"><ExternalLink className="h-3 w-3" /> Mahabhunakasha (official plot map)</a>
          </div>
        </div>
      )}
      <p className="text-[11px] text-slate">
        Private-link pages always show this exact pin on a satellite map. Public pages show it only if the tick below is on; otherwise only the locality.
      </p>
    </div>
  );
}
