import type { Metadata } from "next";
import HomeView from "@/views/HomeView";
import DesignShowcase from "@/components/DesignShowcase";
import { getDesignManifest } from "@/lib/designManifest";

type SearchParams = Promise<{ mode?: string }>;

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const { mode } = await searchParams;
  if (mode === "designs") {
    return {
      title: "Jersey Archive",
      description:
        "Browse the OM SAI SPORTS jersey archive — custom teamwear for schools, colleges, clubs and tournaments.",
      alternates: { canonical: "/designs" },
    };
  }
  return {
    alternates: { canonical: "/" },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { mode } = await searchParams;

  if (mode === "designs") {
    const designs = await getDesignManifest();
    return <DesignShowcase initialDesigns={designs} />;
  }

  return <HomeView />;
}
