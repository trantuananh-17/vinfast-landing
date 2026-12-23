import type { MetadataRoute } from "next";
import {
  getSeoCanonicalOrigin,
  isSeoIndexingEnabled,
} from "@/lib/seo-origin";
import { listPublicSitemapUrls } from "@/server/lib/seo-sitemap-urls";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isSeoIndexingEnabled()) {
    return [];
  }

  const origin = getSeoCanonicalOrigin();
  const rows = await listPublicSitemapUrls();

  return rows.map((row) => ({
    url: `${origin}${row.path}`,
    lastModified: row.lastModified,
    changeFrequency: row.path === "/" ? "daily" : "weekly",
    priority: row.path === "/" ? 1 : row.path.startsWith("/xe/") ? 0.9 : 0.7,
  }));
}