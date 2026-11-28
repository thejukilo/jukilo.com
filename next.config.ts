import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // Wish photos are shrunk in the browser, but leave room for one that couldn't be.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // draw.jukilo.com and the language prefix are handled in src/proxy.ts.
};

export default nextConfig;
