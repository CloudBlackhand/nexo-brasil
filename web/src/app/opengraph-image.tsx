import { ImageResponse } from "next/og";

export const alt = "Nexo Brasil, o Brasil em dados, município por município";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#080B10", color: "#E6EBF2", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
          Nexo <span style={{ color: "#00E5A0", marginLeft: 12 }}>Brasil</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>Quantos domicílios da sua cidade têm ligação à rede de água?</div>
          <div style={{ fontSize: 32, color: "#8A96A8" }}>Compare dois municípios com dados do Censo 2022 do IBGE.</div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {["#2A2F5A", "#2B4F8E", "#2F79B5", "#2AA3B8", "#1CC6A4", "#00E5A0"].map((c) => (
            <div key={c} style={{ width: 120, height: 16, background: c, borderRadius: 4 }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
