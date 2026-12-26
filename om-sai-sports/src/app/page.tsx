import type { Metadata } from "next";
import HomeView from "@/views/HomeView";
import { getDesignManifest } from "@/lib/designManifest";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Static home: no searchParams, so Next can prerender / instead of SSR per request.
export default async function HomePage() {
  const designs = await getDesignManifest();
  return <HomeView initialDesigns={designs} />;
}
