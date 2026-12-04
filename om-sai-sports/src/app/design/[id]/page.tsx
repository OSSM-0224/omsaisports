import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import DesignDetail from "@/features/design/DesignDetail";
import { getDesigns } from "@/lib/data";
import { getDesignManifest } from "@/lib/designManifest";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";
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
      ? `A custom ${m.category} jersey made for ${m.madeFor}. Built for movement, identity, and the moments that bring a team together.`
      : "A custom teamwear concept made for movement, identity and the moments that bring a team together.",
    imageUrl: m.image || m.thumb,
    createdAt: "2026-01-01T00:00:00.000Z",
    featured: m.isNew,
    alt: `${m.title} custom jersey design`,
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
  const { design } = await loadDesign(id);
  if (!design) return { title: "Design not found", robots: { index: false, follow: false } };

  const description =
    design.description ||
    `${design.title} - a custom ${design.category.toLowerCase()} teamwear design by ${SITE_NAME}.`;
  const image = new URL(design.imageUrl, absoluteUrl()).toString();

  return {
    title: design.title,
    description,
    alternates: { canonical: `/design/${design.id}` },
    openGraph: {
      type: "article",
      url: `/design/${design.id}`,
      title: `${design.title} - ${SITE_NAME}`,
      description,
      images: [{ url: image, alt: design.alt || design.title }],
    },
    twitter: { card: "summary_large_image", title: `${design.title} - ${SITE_NAME}`, description, images: [image] },
    other: { "design-id": design.id, "design-category": design.category },
  };
}

export default async function DesignPage({ params }: PageProps) {
  const { id } = await params;
  const { design, manifestDesign, manifest, related } = await loadDesign(id);
  if (!design) notFound();

  const description =
    design.description ||
    `${design.title} - a custom ${design.category.toLowerCase()} teamwear design by ${SITE_NAME}.`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    "@id": absoluteUrl(`/design/${design.id}#design`),
    name: design.title,
    identifier: design.id,
    description,
    image: new URL(design.imageUrl, absoluteUrl()).toString(),
    genre: design.category,
    dateCreated: design.createdAt,
    url: absoluteUrl(`/design/${design.id}`),
    creator: {
      "@type": "Organization",
      name: BRAND.name,
      url: absoluteUrl("/"),
      telephone: BRAND.phoneDisplay,
      address: BRAND.address,
    },
    isPartOf: { "@type": "CollectionPage", name: "Jersey Archive", url: absoluteUrl("/designs") },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <DesignDetail design={design} related={related} manifestDesign={manifestDesign} manifest={manifest} />
    </>
  );
}
