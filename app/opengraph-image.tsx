import { ImageResponse } from "next/og";

export const alt = "ItsSolved.ai: AI Tools & Solutions";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#156064",
          color: "#FFFFFC",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px 96px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Brand row */}
        <div style={{ display: "flex", alignItems: "center", gap: 28 }}>
          {/* Gear mark (simplified circle + check, matches GearLogo palette) */}
          <svg width={96} height={96} viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="46"
              fill="none"
              stroke="#00C49A"
              strokeWidth="3"
              strokeDasharray="5,4"
              strokeLinecap="round"
            />
            <circle cx="50" cy="50" r="38" fill="#00C49A" />
            <circle cx="50" cy="50" r="22" fill="#FFFFFC" />
            <polyline
              points="40,53 47,60 64,41"
              stroke="#156064"
              strokeWidth="7"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div style={{ display: "flex", fontSize: 96, lineHeight: 1, letterSpacing: "-0.02em" }}>
            <span style={{ fontWeight: 300, color: "#FFFFFC" }}>Its</span>
            <span style={{ fontWeight: 800, color: "#F8E16C" }}>Solved</span>
            <span style={{ fontWeight: 300, color: "rgba(255,255,252,0.55)" }}>.ai</span>
          </div>
        </div>

        {/* Tagline */}
        <div
          style={{
            display: "flex",
            marginTop: 56,
            fontSize: 56,
            fontWeight: 400,
            color: "#FFFFFC",
            lineHeight: 1.2,
            letterSpacing: "-0.01em",
          }}
        >
          We solved mundane. You launch legendary.
        </div>

        {/* Footer row */}
        <div
          style={{
            display: "flex",
            marginTop: 72,
            fontSize: 32,
            color: "#00C49A",
            fontWeight: 500,
            letterSpacing: "0.04em",
          }}
        >
          AI tools and solutions, built to ship.
        </div>
      </div>
    ),
    { ...size }
  );
}
