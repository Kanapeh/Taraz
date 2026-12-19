import type { NextConfig } from "next";

// DEMO_EXPORT=1 builds a static demo (no server). Cache Components are not
// supported with static exports, so they are switched off for that build only.
const demo = process.env.DEMO_EXPORT === "1";

const nextConfig: NextConfig = demo
  ? {
      output: "export",
      trailingSlash: true,
      images: { unoptimized: true },
      turbopack: {
        rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
      },
    }
  : {
      cacheComponents: true,
      partialPrefetching: true,
      experimental: {
        instantInsights: { validationLevel: "manual-warning" },
      },
      turbopack: {
        rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
      },
    };

export default nextConfig;
