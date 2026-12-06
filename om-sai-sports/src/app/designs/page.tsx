import type { Metadata } from "next";
import DesignShowcase from "@/components/DesignShowcase";
import { getDesignManifest } from "@/lib/designManifest";
import { supabase } from "@/lib/supabase";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";

type PageProps = {
  searchParams: Promise<{ d?: string | string[] }>;
};

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { d } = await searchParams;
  const id = Array.isArray(d) ? d[0] : d;
  const designs = await getDesignManifest();
  let design = id ? designs.find((item) => item.id === id) : undefined;

  if (!design && id && supabase) {
    const { data } = await supabase
      .from("jersey_designs")
      .select("design_id,title,image_url,thumb_url")
      .eq("design_id", id)
      .maybeSingle();
    if (data) {
      design = {
        id: data.design_id as string,
        title: (data.title as string) || "Jersey Design",
        category: "sports",
        thumb: (data.thumb_url as string) || "",
        image: (data.image_url as string) || undefined,
      } as (typeof designs)[number];
    }
  }

  if (design) {
    const title = `${design.title} — Jersey Design`;
    const description = `View ${design.title} custom jersey design by ${SITE_NAME} in 3D.`;
    const image = absoluteUrl(`/api/og/design?id=${encodeURIComponent(design.id)}`);
    const url = `/designs?d=${encodeURIComponent(design.id)}`;

    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: {
        type: "website",
        url,
        title: `${design.title} — ${SITE_NAME}`,
        description,
        images: [{ url: image, alt: `${design.title} jersey design` }],
      },
      twitter: {
        card: "summary_large_image",
        title: `${design.title} — ${SITE_NAME}`,
        description,
        images: [image],
      },
    };
  }

  return {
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
}

export default async function DesignsPage() {
  const designs = await getDesignManifest();
  return <DesignShowcase initialDesigns={designs} />;
}
