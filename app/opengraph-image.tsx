import { ImageResponse } from "next/og";
import { getSettings } from "@/lib/data";

export const alt = "Jiwani Properties";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const s = await getSettings();
  const [first, ...rest] = s.brand_name.split(" ");
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#F7F3EC" }}>
        <svg width="220" height="220" viewBox="0 0 100 100" fill="none">
          <path d="M16 44 L50 14 L84 44" stroke="#C8432B" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M64 46 V68 a19 19 0 0 1 -38 0" stroke="#141414" strokeWidth="11" strokeLinecap="round" />
          <rect x="34" y="42" width="11" height="11" rx="2" fill="#C8432B" />
        </svg>
        <div style={{ display: "flex", alignItems: "center", marginTop: 26 }}>
          <div style={{ fontSize: 92, fontWeight: 800, color: "#141414", letterSpacing: 1, textTransform: "uppercase" }}>{first}</div>
          <div style={{ width: 3, height: 70, background: "#C8432B", margin: "0 30px" }} />
          <div style={{ fontSize: 34, fontWeight: 500, color: "#6B6860", letterSpacing: 12, textTransform: "uppercase" }}>{rest.join(" ")}</div>
        </div>
      </div>
    ),
    size,
  );
}
