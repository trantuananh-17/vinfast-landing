import "server-only";

import { desc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { blogPosts, vehicles } from "@/server/db/schema";

export type SitemapUrlRow = {
  path: string;
  lastModified: Date;
};

export async function listPublicSitemapUrls(): Promise<SitemapUrlRow[]> {
  const staticPages: SitemapUrlRow[] = [
    { path: "/", lastModified: new Date() },
    { path: "/tin-tuc", lastModified: new Date() },
  ];

  let vehicleRows: SitemapUrlRow[] = [];
  let blogRows: SitemapUrlRow[] = [];

  try {
    const publishedVehicles = await db
      .select({
        slug: vehicles.slug,
        updatedAt: vehicles.updatedAt,
      })
      .from(vehicles)
      .where(eq(vehicles.isPublished, true));

    vehicleRows = publishedVehicles.map((v) => ({
      path: `/xe/${v.slug}`,
      lastModified: v.updatedAt,
    }));

    const publishedPosts = await db
      .select({
        slug: blogPosts.slug,
        updatedAt: blogPosts.updatedAt,
      })
      .from(blogPosts)
      .where(eq(blogPosts.status, "published"))
      .orderBy(desc(blogPosts.updatedAt));

    blogRows = publishedPosts.map((p) => ({
      path: `/tin-tuc/${p.slug}`,
      lastModified: p.updatedAt,
    }));
  } catch (err) {
    console.warn("[sitemap] DB unavailable, static URLs only", err);
  }

  return [...staticPages, ...vehicleRows, ...blogRows];
}