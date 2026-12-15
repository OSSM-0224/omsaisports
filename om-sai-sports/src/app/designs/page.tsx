import type { Metadata } from "next";
import DesignShowcase from "@/components/DesignShowcase";
import { getDesignManifest } from "@/lib/designManifest";
import { supabase } from "@/lib/supabase";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/seo";
import { BRAND } from "@/lib/config";

type PageProps = {
  searchParams: Promise<{ d?: string | string[] }>;
};

const DEFAULT_TITLE = "Custom Jersey Designs & Sports Jersey Archive";
const DEFAULT_DESCRIPTION =
  "Explore custom jersey designs by OM SAI SPORTS, Navi Mumbai. Browse cricket, football, school, college, club and tournament jerseys made with premium sublimation printing. Pick a design and order your team kit on WhatsApp.";

export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { d } = await searchParams;
  const id = Array.isArray(d) ? d[0] : d;
  const designs = await getDesignManifest();
  let design = id ? designs.find((item) => item.id === id) : undefined;

  if (!design && id && supabase) {
    const { data } = await supabase
      .from("jersey_designs")
      .select("design_id,title,image_url,thumb_url,category")
      .eq("design_id", id)
      .maybeSingle();
    if (data) {
      design = {
        id: data.design_id as string,
        title: (data.title as string) || "Jersey Design",
        category: ((data.category as string) || "sports") as (typeof designs)[number]["category"],
        thumb: (data.thumb_url as string) || "",
        image: (data.image_url as string) || undefined,
      } as (typeof designs)[number];
    }
  }

  if (design) {
    const title = `${design.title} | Custom ${design.category === "festival" ? "Festival" : "Sports"} Jersey Design`;
    const description = `View ${design.title} (${design.id}) by ${SITE_NAME}. A custom ${design.category} jersey design made in Navi Mumbai for teams, schools, clubs and tournaments. See it in 3D and order your team kit on WhatsApp.`;
    const image = absoluteUrl(`/api/og/design?id=${encodeURIComponent(design.id)}`);
    const url = `/designs?d=${encodeURIComponent(design.id)}`;

    return {
      title,
      description,
      alternates: { canonical: url },
      keywords: [
        `${design.title} jersey`,
        "custom jersey design",
        "sports jersey Navi Mumbai",
        "team jersey maker",
        "sublimation jersey",
        `${design.category} jersey`,
        SITE_NAME,
      ],
      openGraph: {
        type: "website",
        url,
        title: `${design.title} - ${SITE_NAME}`,
        description,
        images: [{ url: image, alt: `${design.title} custom jersey design by ${SITE_NAME}` }],
      },
      twitter: {
        card: "summary_large_image",
        title: `${design.title} - ${SITE_NAME}`,
        description,
        images: [image],
      },
      robots: { index: true, follow: true },
    };
  }

  return {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    alternates: { canonical: "/designs" },
    keywords: [
      "custom jersey designs",
      "sports jersey Navi Mumbai",
      "cricket jersey design",
      "football jersey design",
      "school jersey maker",
      "college team jerseys",
      "club jersey printing",
      "sublimation jersey Navi Mumbai",
      "custom teamwear India",
      "OM SAI SPORTS jersey archive",
    ],
    openGraph: {
      type: "website",
      url: "/designs",
      title: `${DEFAULT_TITLE} - ${SITE_NAME}`,
      description: DEFAULT_DESCRIPTION,
      images: [{ url: "/HeroSectionbackgrounImage.webp", alt: "OM SAI SPORTS custom jersey design archive" }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${DEFAULT_TITLE} - ${SITE_NAME}`,
      description: DEFAULT_DESCRIPTION,
      images: ["/HeroSectionbackgrounImage.webp"],
    },
    robots: { index: true, follow: true },
  };
}

export default async function DesignsPage() {
  const designs = await getDesignManifest();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": absoluteUrl("/designs#collection"),
    name: "Custom Jersey Designs Archive - OM SAI SPORTS",
    description: DEFAULT_DESCRIPTION,
    url: absoluteUrl("/designs"),
    inLanguage: "en-IN",
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: SITE_URL },
    about: [
      "Custom sports jerseys",
      "Cricket jerseys",
      "Football jerseys",
      "School team jerseys",
      "College team jerseys",
      "Club jerseys",
    ],
    provider: {
      "@type": "LocalBusiness",
      name: BRAND.name,
      telephone: BRAND.phoneDisplay,
      address: BRAND.address,
      areaServed: BRAND.region,
      url: SITE_URL,
    },
    mainEntity: {
      "@type": "ItemList",
      name: "OM SAI SPORTS Jersey Designs",
      numberOfItems: designs.length,
      itemListElement: designs.slice(0, 60).map((design, index) => ({
        "@type": "ListItem",
        position: index + 1,
        url: absoluteUrl(`/design/${design.id}`),
        name: design.title,
        image: design.image || design.thumb ? absoluteUrl(design.image || design.thumb) : undefined,
      })),
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Jersey Designs", item: absoluteUrl("/designs") },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <DesignShowcase initialDesigns={designs} />
    </>
  );
}
