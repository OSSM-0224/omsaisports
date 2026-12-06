import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import DesignDetail from "@/features/design/DesignDetail";
import { getDesigns } from "@/lib/data";
import { getDesignManifest } from "@/lib/designManifest";
import { absoluteUrl, SITE_NAME, SITE_URL } from "@/lib/seo";
import { BRAND } from "@/lib/config";
import type { Design } from "@/types";
import type { JerseyDesign } from "@/lib/designs";

type PageProps = {
  params: Promise<{ id: string }>;
};

export const revalidate = 60;
export const dynamicParams = true;

function manifestToDesign(m: JerseyDesign): Design {
  const categoryLabel = (m.category.charAt(0).toUpperCase() + m.category.slice(1)) as Design["category"];
  return {
    id: m.id,
    title: m.title,
    category: categoryLabel,
    description: m.madeFor
      ? `Custom ${m.category} jersey design made for ${m.madeFor} by OM SAI SPORTS, Navi Mumbai. Personalised teamwear with your name, number, colours and logo, crafted with premium sublimation printing.`
      : `Custom ${m.category} jersey design by OM SAI SPORTS, Navi Mumbai. Personalised teamwear with your team name, number, colours and logo, crafted with premium sublimation printing.`,
    imageUrl: m.image || m.thumb,
    createdAt: "2026-01-01T00:00:00.000Z",
    featured: m.isNew,
    alt: `${m.title} custom ${m.category} jersey design by OM SAI SPORTS`,
  };
}

const loadDesign = cache(async (id: string) => {
  const [designs, manifest] = await Promise.all([getDesigns(), getDesignManifest()]);
  const manifestDesign = manifest.find((item) => item.id === id) ?? null;
  let design = designs.find((item) => item.id === id) ?? null;

  if (!design && manifestDesign) {
    design = manifestToDesign(manifestDesign);
  }

  if (design && manifestDesign) {
    design = {
      ...design,
      imageUrl: manifestDesign.image || design.imageUrl,
      alt: design.alt || `${manifestDesign.title} custom jersey design`,
    };
  }

  const related = design
    ? designs
        .filter((item) => item.id !== design.id)
        .sort((a, b) => Number(b.category === design.category) - Number(a.category === design.category))
        .slice(0, 3)
    : [];

  const relatedManifest = manifestDesign
    ? manifest
        .filter((item) => item.id !== manifestDesign.id)
        .sort((a, b) => Number(b.category === manifestDesign.category) - Number(a.category === manifestDesign.category))
        .slice(0, 3)
        .map(manifestToDesign)
    : [];

  return { design, manifestDesign, manifest, related: related.length > 0 ? related : relatedManifest };
});

export async function generateStaticParams() {
  const [designs, manifest] = await Promise.all([getDesigns(), getDesignManifest()]);
  const ids = new Set<string>([...designs.map((d) => d.id), ...manifest.map((d) => d.id)]);
  return Array.from(ids).map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { design, manifestDesign } = await loadDesign(id);
  if (!design) return { title: "Design not found", robots: { index: false, follow: false } };

  const category = design.category.toLowerCase();
  const description =
    design.description ||
    `${design.title} is a custom ${category} jersey design by ${SITE_NAME} in Navi Mumbai. Personalised teamwear with your team name, number and colours. Order this jersey design on WhatsApp.`;
  const image = new URL(design.imageUrl, absoluteUrl()).toString();
  const title = `${design.title} | Custom ${design.category} Jersey Design`;
  const keywords = [
    `${design.title} jersey`,
    `custom ${category} jersey`,
    "custom jersey design",
    "sports jersey Navi Mumbai",
    "team jersey maker Navi Mumbai",
    "sublimation jersey printing",
    "personalised team kit",
    `${category} teamwear`,
    SITE_NAME,
    ...(manifestDesign?.madeFor ? [`${manifestDesign.madeFor} jersey`] : []),
  ];

  return {
    title,
    description,
    alternates: { canonical: `/design/${design.id}` },
    keywords,
    openGraph: {
      type: "article",
      url: `/design/${design.id}`,
      title: `${design.title} - Custom Jersey by ${SITE_NAME}`,
      description,
      images: [{ url: image, alt: design.alt || `${design.title} custom jersey design` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${design.title} - Custom Jersey by ${SITE_NAME}`,
      description,
      images: [image],
    },
    robots: { index: true, follow: true },
    other: { "design-id": design.id, "design-category": design.category },
  };
}

export default async function DesignPage({ params }: PageProps) {
  const { id } = await params;
  const { design, manifestDesign, manifest, related } = await loadDesign(id);
  if (!design) notFound();

  const category = design.category.toLowerCase();
  const description =
    design.description ||
    `${design.title} is a custom ${category} jersey design by ${SITE_NAME} in Navi Mumbai. Personalised teamwear with your team name, number and colours.`;
  const image = new URL(design.imageUrl, absoluteUrl()).toString();
  const pageUrl = absoluteUrl(`/design/${design.id}`);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": absoluteUrl(`/design/${design.id}#design`),
    name: `${design.title} - Custom ${design.category} Jersey Design`,
    identifier: design.id,
    description,
    image,
    genre: `${design.category} sports jersey`,
    keywords: [
      `custom ${category} jersey`,
      "custom jersey Navi Mumbai",
      "team jersey printing",
      "sublimation jersey",
      "personalised sports jersey",
      BRAND.name,
    ].join(", "),
    dateCreated: design.createdAt,
    url: pageUrl,
    creator: {
      "@type": "Organization",
      name: BRAND.name,
      url: absoluteUrl("/"),
      telephone: BRAND.phoneDisplay,
      address: {
        "@type": "PostalAddress",
        streetAddress: BRAND.address,
        addressLocality: "Navi Mumbai",
        addressRegion: "Maharashtra",
        addressCountry: "IN",
      },
    },
    provider: {
      "@type": "LocalBusiness",
      name: BRAND.name,
      areaServed: BRAND.region,
      telephone: BRAND.phoneDisplay,
      url: SITE_URL,
    },
    isPartOf: { "@type": "CollectionPage", name: "Jersey Archive", url: absoluteUrl("/designs") },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      { "@type": "ListItem", position: 2, name: "Jersey Designs", item: absoluteUrl("/designs") },
      { "@type": "ListItem", position: 3, name: design.title, item: pageUrl },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <DesignDetail design={design} related={related} manifestDesign={manifestDesign} manifest={manifest} />
    </>
  );
}
