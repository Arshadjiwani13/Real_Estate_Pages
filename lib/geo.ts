/** Reads latitude and longitude from a Google Maps / Google Earth link or from typed coordinates. */
export function parseCoords(input: string): { lat: number; lng: number } | null {
  const s = decodeURIComponent(input.trim());
  const ok = (lat: number, lng: number) => (Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && !(lat === 0 && lng === 0) ? { lat: round(lat), lng: round(lng) } : null);
  const num = "(-?\\d{1,3}(?:\\.\\d+)?)";
  const patterns = [
    new RegExp(`!3d${num}!4d${num}`), // place pin inside a Google Maps link (most exact)
    new RegExp(`[?&](?:q|query|ll|destination|center)=${num},\\s*${num}`),
    new RegExp(`@${num},${num}`), // map centre / Google Earth view
    new RegExp(`^${num}\\s*[, ]\\s*${num}$`), // "20.3893, 78.1306"
  ];
  for (const re of patterns) {
    const m = re.exec(s);
    if (m) return ok(Number(m[1]), Number(m[2]));
  }
  // 20°23'21.5"N 78°07'50.2"E
  const dms = /(\d{1,3})°\s*(\d{1,2})['′]\s*([\d.]+)["″]?\s*([NS])[\s,]+(\d{1,3})°\s*(\d{1,2})['′]\s*([\d.]+)["″]?\s*([EW])/i.exec(s);
  if (dms) {
    const lat = (+dms[1] + +dms[2] / 60 + +dms[3] / 3600) * (/s/i.test(dms[4]) ? -1 : 1);
    const lng = (+dms[5] + +dms[6] / 60 + +dms[7] / 3600) * (/w/i.test(dms[8]) ? -1 : 1);
    return ok(lat, lng);
  }
  return null;
}

const round = (n: number) => Math.round(n * 1e6) / 1e6;

export const googleMapsUrl = (lat: number, lng: number) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
export const directionsUrl = (lat: number, lng: number) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
export const googleEarthUrl = (lat: number, lng: number) => `https://earth.google.com/web/@${lat},${lng},300a,800d,35y,0h,0t,0r`;
export const satelliteEmbed = (lat: number, lng: number, zoom = 17) => `https://maps.google.com/maps?q=${lat},${lng}&t=k&z=${zoom}&output=embed`;
