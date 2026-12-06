import { zValidator } from "@hono/zod-validator";
import { and, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "@/server/db/client";
import { resolveBlogPostCta } from "@/lib/blog-cta";
import { blogPosts } from "@/server/db/schema";

export const publicBlogRouter = new Hono()
  .get(
    "/",
    zValidator(
      "query",
      z.object({
        limit: z.coerce.number().min(1).max(50).default(12),
        offset: z.coerce.number().min(0).default(0),
        search: z.string().optional(),
      }),
    ),
    async (c) => {
      const { limit, offset, search } = c.req.valid("query");
      const conditions = [eq(blogPosts.status, "published")];
      if (search) {
        conditions.push(
          or(
            ilike(blogPosts.title, `%${search}%`),
            ilike(blogPosts.excerpt, `%${search}%`),
          )!,
        );
      }

      const where = and(...conditions);
      const [items, totalRow] = await Promise.all([
        db
          .select()
          .from(blogPosts)
          .where(where)
          .orderBy(
            asc(
              sql`CASE WHEN ${blogPosts.featuredRank} IS NULL THEN 1 ELSE 0 END`,
            ),
            asc(blogPosts.featuredRank),
            desc(blogPosts.publishedAt),
          )
          .limit(limit)
          .offset(offset),
        db
          .select({ count: sql<number>`count(*)` })
          .from(blogPosts)
          .where(where),
      ]);

      return c.json({
        items: items.map(mapSummary),
        total: Number(totalRow[0]?.count ?? 0),
        limit,
        offset,
      });
    },
  )
  .get("/:slug", async (c) => {
    const slug = c.req.param("slug");
    const row = await db.query.blogPosts.findFirst({
      where: and(eq(blogPosts.slug, slug), eq(blogPosts.status, "published")),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    const resolved = resolveBlogPostCta(row.bodyMd, row.ctaLabel, row.ctaHref);
    return c.json({
      ...mapSummary(row),
      bodyMd: resolved.bodyMd,
      ctaLabel: resolved.ctaLabel,
      ctaHref: resolved.ctaHref,
      viewCount: row.viewCount,
    });
  });

function mapSummary(row: typeof blogPosts.$inferSelect) {
  const cover = row.coverImageSrc;
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    coverImage: cover,
    publishedAt: row.publishedAt?.toISOString() ?? null,
    tags: row.tags,
    featuredRank: row.featuredRank,
    viewCount: row.viewCount,
  };
}