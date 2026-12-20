import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Ҳамаи саҳифаҳо шахсӣ ва динамикӣ мебошанд — Cache Components ҳоло лозим нест (ниг. docs/DECISIONS.md)
  cacheComponents: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
