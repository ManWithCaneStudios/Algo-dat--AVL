import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // Im Dev-Modus blockiert Next.js Skripte für alle Adressen außer localhost. Damit das Spiel
  // auch über die LAN-IP (z. B. vom Handy oder einem zweiten Rechner) klickbar ist, hier freigeben.
  allowedDevOrigins: ["192.168.178.76"],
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
};

export default nextConfig;
