import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  sassOptions: {
    loadPaths: [path.join(process.cwd(), "src/styles")],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "**.supabase.co" },
    ],
  },
  outputFileTracingIncludes: {
    "/api/admin/invoices/**": [
      "./public/fonts/Barlow-*.ttf",
      "./public/brand/oss-logo-full.png",
      "./public/brand/oss-shield.png",
    ],
  },
};

export default nextConfig;
