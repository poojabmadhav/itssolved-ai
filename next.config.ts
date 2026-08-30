import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,

  // /macros is a self-contained static PWA in public/macros.html.
  // It is deliberately outside the Next app tree so it can be lifted into
  // its own app later without untangling it from the site.
  async rewrites() {
    return [{ source: "/macros", destination: "/macros.html" }];
  },

  async headers() {
    return [
      {
        source: "/macros-sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Service-Worker-Allowed", value: "/macros" },
        ],
      },
      {
        // Personal tracker — keep it out of search results.
        source: "/macros",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
      },
    ];
  },
};

export default nextConfig;
