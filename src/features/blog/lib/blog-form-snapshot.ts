import { sanitizeArticleHtml } from "@/features/blog/lib/article-content";
import { stripEmbeddedBlogCta } from "@/features/blog/lib/blog-cta";

export type BlogFormSnapshot = {
  title: string;
  excerpt: string;
  status: string;
  category: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
};

export function blogFormBodyFingerprint(html: string) {
  return stripEmbeddedBlogCta(sanitizeArticleHtml(html))
    .replace(/\s+/g, " ")
    .trim();
}

export function createBlogFormSnapshot(input: {
  title: string;
  excerpt: string;
  status: string;
  category: string;
  bodyHtml: string;
  ctaLabel: string;
  ctaHref: string;
}): BlogFormSnapshot {
  return {
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    status: input.status,
    category: input.category,
    body: blogFormBodyFingerprint(input.bodyHtml),
    ctaLabel: input.ctaLabel.trim(),
    ctaHref: input.ctaHref.trim(),
  };
}

export function snapshotsEqual(a: BlogFormSnapshot, b: BlogFormSnapshot) {
  return JSON.stringify(a) === JSON.stringify(b);
}