import { scheduleMediaClaim } from "@/server/modules/media/lib/media-registry";
import { extractImageUrlsFromMarkdown } from "@/server/modules/media/lib/media-url-extract";
import { logAdminAction } from "@/server/shared/audit";
import { slugify } from "@/server/shared/slug";
import type { z } from "zod";
import { blogPostBodySchema } from "../dto/blog.dto";
import { blogRepository } from "../repositories/blog.repository";

type PostBody = z.infer<typeof blogPostBodySchema>;

function mediaUrlsForPost(row: {
  coverImageSrc: string | null;
  bodyMd: string | null;
  id: string;
}) {
  return [
    ...(row.coverImageSrc?.trim() ? [row.coverImageSrc.trim()] : []),
    ...extractImageUrlsFromMarkdown(row.bodyMd ?? ""),
  ];
}

export const blogAdminService = {
  list(params: Parameters<typeof blogRepository.listAdmin>[0]) {
    return blogRepository.listAdmin(params);
  },

  getById(id: string) {
    return blogRepository.findById(id);
  },

  async create(body: PostBody, userId: string) {
    const slug = body.slug ?? slugify(body.title);
    const row = await blogRepository.create({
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
    });
    await logAdminAction({
      userId,
      action: "create",
      entity: "blog_post",
      entityId: row.id,
    });
    scheduleMediaClaim(mediaUrlsForPost(row), {
      type: "blog_post",
      id: row.id,
    });
    return row;
  },

  async update(id: string, body: Partial<PostBody>, userId: string) {
    const patch: Record<string, unknown> = { ...body, updatedAt: new Date() };
    if (body.status === "published") {
      patch.publishedAt = new Date();
    }
    const row = await blogRepository.update(id, patch);
    if (!row) return null;
    await logAdminAction({
      userId,
      action: "update",
      entity: "blog_post",
      entityId: id,
    });
    scheduleMediaClaim(mediaUrlsForPost(row), {
      type: "blog_post",
      id: row.id,
    });
    return row;
  },

  async remove(id: string, userId: string) {
    await blogRepository.delete(id);
    await logAdminAction({
      userId,
      action: "delete",
      entity: "blog_post",
      entityId: id,
    });
  },
};