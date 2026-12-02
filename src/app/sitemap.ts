import type { MetadataRoute } from "next";
import { SITE_CONFIG } from "@/config/site";
import { getStorefrontCatalogData } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories } = await getStorefrontCatalogData();
  const now = new Date();

  const nonEmptyCategories = categories.filter((c) =>
    products.some((p) => p.category === c)
  );

  return [
    {
      url: SITE_CONFIG.siteUrl,
      lastModified: now,
      changeFrequency: "daily",
      priority: 1.0,
    },
    {
      url: `${SITE_CONFIG.siteUrl}/tienda`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.95,
    },
    {
      url: `${SITE_CONFIG.siteUrl}/llms.txt`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...nonEmptyCategories.map((category) => ({
      url: `${SITE_CONFIG.siteUrl}/tienda?categoria=${encodeURIComponent(category)}`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.85,
    })),
  ];
}
