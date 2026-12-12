import { zValidator } from "@hono/zod-validator";
import { and, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "@/server/db/client";
import { blogPosts } from "@/server/db/schema";
import type { AuthVariables } from "@/server/hono/middleware/session";
import { logAdminAction } from "@/server/lib/audit";
import {
  decodeAdminCursor,
  encodeAdminCursor,
  type CursorPageResult,
} from "@/server/lib/admin-cursor";
import { scheduleMediaClaim } from "@/server/lib/media-registry";
import {
  extractImageUrlsFromMarkdown,
} from "@/server/lib/media-url-extract";
import { slugify } from "@/server/lib/slug";

const postBody = z.object({
  title: z.string().min(1),
  slug: z.string().optional(),
  excerpt: z.string().min(1),
  bodyMd: z.string().optional(),
  coverImageSrc: z.string().optional().nullable(),
  status: z.enum(["draft", "published"]).optional(),
  tags: z.array(z.string()).optional(),
  ctaLabel: z.string().nullable().optional(),
  ctaHref: z.string().nullable().optional(),
  featuredRank: z.number().nullable().optional(),
});

export const adminBlogPostsRouter = new Hono<{ Variables: AuthVariables }>()
  .get(
    "/",
    zValidator(
      "query",
      z.object({
        limit: z.coerce.number().min(1).max(100).default(20),
        cursor: z.string().optional(),
        search: z.string().optional(),
        status: z.string().optional(),
      }),
    ),
    async (c) => {
      const { limit, cursor, search, status } = c.req.valid("query");
      const baseFilters: SQL[] = [];
      if (search) baseFilters.push(ilike(blogPosts.title, `%${search}%`));
      if (status) baseFilters.push(eq(blogPosts.status, status));
      const baseWhere =
        baseFilters.length > 0 ? and(...baseFilters) : undefined;

      const decoded = cursor
        ? decodeAdminCursor<{ t: string; id: string }>(cursor)
        : null;
      if (cursor && !decoded) {
        return c.json({ error: "Invalid cursor" }, 400);
      }

      const pageFilters = [...baseFilters];
      if (decoded) {
        pageFilters.push(
          sql`(${blogPosts.updatedAt}, ${blogPosts.id}) < (${decoded.t}::timestamptz, ${decoded.id}::uuid)`,
        );
      }
      const pageWhere =
        pageFilters.length > 0 ? and(...pageFilters) : undefined;
      const take = limit + 1;

      const [rows, totalRow] = await Promise.all([
        db
          .select()
          .from(blogPosts)
          .where(pageWhere)
          .orderBy(desc(blogPosts.updatedAt), desc(blogPosts.id))
          .limit(take),
        db
          .select({ count: sql<number>`count(*)` })
          .from(blogPosts)
          .where(baseWhere),
      ]);

      const hasNextPage = rows.length > limit;
      const items = hasNextPage ? rows.slice(0, limit) : rows;
      const last = items[items.length - 1];
      const nextCursor =
        hasNextPage && last
          ? encodeAdminCursor({
              t: last.updatedAt.toISOString(),
              id: last.id,
            })
          : null;

      const body: CursorPageResult<(typeof items)[number]> = {
        items,
        total: Number(totalRow[0]?.count ?? 0),
        limit,
        nextCursor,
        hasNextPage,
      };
      return c.json(body);
    },
  )
  .get("/:id", async (c) => {
    const row = await db.query.blogPosts.findFirst({
      where: eq(blogPosts.id, c.req.param("id")),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    return c.json(row);
  })
  .post("/", zValidator("json", postBody), async (c) => {
    const body = c.req.valid("json");
    const user = c.get("user");
    const slug = body.slug ?? slugify(body.title);
    const [row] = await db
      .insert(blogPosts)
      .values({
        title: body.title,
        slug,
        excerpt: body.excerpt,
        bodyMd: body.bodyMd ?? "",
        coverImageSrc: body.coverImageSrc,
        status: body.status ?? "draft",
        tags: body.tags ?? [],
        ctaLabel: body.ctaLabel ?? null,
        ctaHref: body.ctaHref ?? null,
        featuredRank: body.featuredRank ?? null,
        publishedAt: body.status === "published" ? new Date() : null,
      })
      .returning();
    await logAdminAction({
      userId: user.id,
      action: "create",
      entity: "blog_post",
      entityId: row.id,
    });
    const urls = [
      ...(row.coverImageSrc?.trim() ? [row.coverImageSrc.trim()] : []),
      ...extractImageUrlsFromMarkdown(row.bodyMd),
    ];
    scheduleMediaClaim(urls, { type: "blog_post", id: row.id });
    return c.json(row, 201);
  })
  .patch("/:id", zValidator("json", postBody.partial()), async (c) => {
    const id = c.req.param("id");
    const body = c.req.valid("json");
    const user = c.get("user");
    const patch: Record<string, unknown> = { ...body, updatedAt: new Date() };
    if (body.status === "published") {
      patch.publishedAt = new Date();
    }
    const [row] = await db
      .update(blogPosts)
      .set(patch)
      .where(eq(blogPosts.id, id))
      .returning();
    if (!row) return c.json({ error: "Not found" }, 404);
    await logAdminAction({
      userId: user.id,
      action: "update",
      entity: "blog_post",
      entityId: id,
    });
    const urls = [
      ...(row.coverImageSrc?.trim() ? [row.coverImageSrc.trim()] : []),
      ...extractImageUrlsFromMarkdown(row.bodyMd),
    ];
    scheduleMediaClaim(urls, { type: "blog_post", id: row.id });
    return c.json(row);
  })
  .delete("/:id", async (c) => {
    const id = c.req.param("id");
    const user = c.get("user");
    await db.delete(blogPosts).where(eq(blogPosts.id, id));
    await logAdminAction({
      userId: user.id,
      action: "delete",
      entity: "blog_post",
      entityId: id,
    });
    return c.json({ ok: true });
  });