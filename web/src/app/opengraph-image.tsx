import { ImageResponse } from "next/og";

export const alt = "Nexo Brasil, painel de indicadores municipais";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#FFFFFF", color: "#333333", borderTop: "24px solid #071D41", padding: 72, fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", fontSize: 40, fontWeight: 700 }}>
          <span style={{ color: "#071D41" }}>Nexo</span> <span style={{ color: "#1351B4", marginLeft: 12 }}>Brasil</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, color: "#071D41" }}>Saneamento, educação e saúde da sua cidade, em números.</div>
          <div style={{ fontSize: 32, color: "#555555" }}>Compare dois municípios com dados oficiais do IBGE.</div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {["#B2182B", "#EF8A62", "#FDDBC7", "#D1E5F0", "#67A9CF", "#2166AC"].map((c) => (
            <div key={c} style={{ width: 120, height: 16, background: c, borderRadius: 4 }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
