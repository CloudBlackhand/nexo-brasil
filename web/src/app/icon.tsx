import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: 32, height: 32, display: "flex", background: "#1351B4", borderRadius: 6, position: "relative" }}>
        <div style={{ position: "absolute", left: 7, top: 17, width: 4, height: 8, background: "#fff", borderRadius: 1 }} />
        <div style={{ position: "absolute", left: 14, top: 11, width: 4, height: 14, background: "#fff", borderRadius: 1 }} />
        <div style={{ position: "absolute", left: 21, top: 7, width: 4, height: 18, background: "#FFCD07", borderRadius: 1 }} />
      </div>
    ),
    size,
  );
}
