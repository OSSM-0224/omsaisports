import type { Metadata } from "next";
import DesignShowcase from "@/components/DesignShowcase";
import { getDesignManifest } from "@/lib/designManifest";

export const metadata: Metadata = {
  title: "Jersey Archive",
  description:
    "Browse the OM SAI SPORTS jersey archive — custom teamwear for schools, colleges, clubs and tournaments. Open any design in 3D.",
  alternates: { canonical: "/designs" },
  openGraph: {
    type: "website",
    url: "/designs",
    title: "Jersey Archive — OM SAI SPORTS",
    description:
      "Every custom jersey design in one archive. Find your team colours and start an order.",
    images: ["/HeroSectionbackgrounImage.png"],
  },
};

export default async function DesignsPage() {
  const designs = await getDesignManifest();
  return <DesignShowcase initialDesigns={designs} />;
}
