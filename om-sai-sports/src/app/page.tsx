import type { Metadata } from "next";
import HomeView from "@/views/HomeView";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

// Static home: no searchParams, so Next can prerender / instead of SSR per request.
export default function HomePage() {
  return <HomeView />;
}
