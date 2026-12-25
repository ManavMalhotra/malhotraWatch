import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  // A stored page is never shown more than an hour old, so an ended offer cannot linger.
  expireTime: 3600,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default config;
