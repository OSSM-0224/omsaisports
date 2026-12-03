import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import DesignDetail from "@/features/design/DesignDetail";
import { getDesigns } from "@/lib/data";
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME } from "@/lib/seo";
import { BRAND } from "@/lib/config";

type PageProps = {
  params: Promise<{ id: string }>;
};

export const revalidate = 60;
export const dynamicParams = true;

const loadDesign = cache(async (id: string) => {
  const designs = await getDesigns();
  const design = designs.find((item) => item.id === id) ?? null;
  const related = design
    ? designs
        .filter((item) => item.id !== design.id)
        .sort(
          (a, b) =>
            Number(b.category === design.category) -
            Number(a.category === design.category),
        )
        .slice(0, 3)
    : [];
  return { design, related };
});

export async function generateStaticParams() {
  const designs = await getDesigns();
  return designs.map((design) => ({ id: design.id }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { design } = await loadDesign(id);

  if (!design) {
    return {
      title: "Design not found",
      robots: { index: false, follow: false },
    };
  }

  const description =
    design.description ||
    `${design.title} — a custom ${design.category.toLowerCase()} teamwear design by ${SITE_NAME}.`;
  const image = new URL(design.imageUrl, absoluteUrl()).toString();

  return {
    title: design.title,
    description,
    alternates: { canonical: `/design/${design.id}` },
    openGraph: {
      type: "article",
      url: `/design/${design.id}`,
      title: `${design.title} — ${SITE_NAME}`,
      description,
      images: [{ url: image, alt: design.alt || design.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${design.title} — ${SITE_NAME}`,
      description,
      images: [image],
    },
    other: {
      "design-id": design.id,
      "design-category": design.category,
    },
  };
}

export default async function DesignPage({ params }: PageProps) {
  const { id } = await params;
  const { design, related } = await loadDesign(id);

  if (!design) notFound();

  const description =
    design.description ||
    `${design.title} — a custom ${design.category.toLowerCase()} teamwear design by ${SITE_NAME}.`;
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
    isPartOf: {
      "@type": "CollectionPage",
      name: "Jersey Archive",
      url: absoluteUrl("/designs"),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <DesignDetail design={design} related={related} />
    </>
  );
}
