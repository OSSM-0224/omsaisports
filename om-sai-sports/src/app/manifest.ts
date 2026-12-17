import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "OM SAI SPORTS Admin",
    short_name: "OSS Orders",
    description: "Regular customer orders, balances, and jersey management for OM SAI SPORTS.",
    start_url: "/admin/regular-orders",
    scope: "/",
    display: "standalone",
    background_color: "#0a0a0a",
    theme_color: "#ff5a24",
    orientation: "portrait",
    icons: [
      {
        src: "/favicon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/apple-touch-icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
