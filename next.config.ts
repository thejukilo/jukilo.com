import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    // draw.jukilo.com serves the name draw at its root. Links inside the app
    // keep their /draw/... paths, which work on both hosts.
    const drawHost = { type: "host" as const, value: "draw.jukilo.com" };
    return {
      beforeFiles: [{ source: "/", has: [drawHost], destination: "/draw" }],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
