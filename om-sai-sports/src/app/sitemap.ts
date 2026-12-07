import type { MetadataRoute } from "next";
import { getDesigns } from "@/lib/data";
import { absoluteUrl } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const designs = await getDesigns();
  const now = new Date();

  return [
    {
      url: absoluteUrl("/"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: absoluteUrl("/designs"),
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/tap"),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    ...designs.map((design) => ({
      url: absoluteUrl(`/design/${design.id}`),
      lastModified: new Date(design.createdAt),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
