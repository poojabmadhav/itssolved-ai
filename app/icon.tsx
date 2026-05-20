import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#156064",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 6,
        }}
      >
        <svg width={28} height={28} viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="42" fill="#00C49A" />
          <circle cx="50" cy="50" r="22" fill="#FFFFFC" />
          <polyline
            points="40,53 47,60 64,41"
            stroke="#156064"
            strokeWidth="9"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    ),
    { ...size }
  );
}
