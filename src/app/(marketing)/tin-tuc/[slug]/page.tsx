import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogPostCtaLink } from "@/features/marketing/components/blog-post-cta-link";
import { BlogPostViewTracker } from "@/features/marketing/components/blog-post-view-tracker";
import { JsonLdArticle } from "@/features/seo/components/json-ld";
import { MarkdownArticle } from "@/features/blog/lib/markdown";
import { getPublicBlogPost } from "@/features/marketing/lib/landing-api";
import { notFoundIfLandingMissing } from "@/features/marketing/lib/landing-not-found";
import { buildSeoMetadata } from "@/features/marketing/lib/seo-metadata";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const post = await getPublicBlogPost(slug);
    if (!post) return { title: "Bài viết" };
    return buildSeoMetadata({
      title: post.title,
      description: post.excerpt?.trim() || post.title,
      pathname: `/tin-tuc/${post.slug}`,
      ogImage: post.coverImage,
      ogType: "article",
    });
  } catch {
    return { title: "Bài viết" };
  }
}

function formatViewCount(n: number) {
  return new Intl.NumberFormat("vi-VN").format(n);
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let post: Awaited<ReturnType<typeof getPublicBlogPost>> | null = null;
  try {
    post = await getPublicBlogPost(slug);
  } catch (error) {
    notFoundIfLandingMissing(error);
  }
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <JsonLdArticle post={post} />
      <BlogPostViewTracker slug={slug} />
      <Link href="/tin-tuc" className="text-sm font-semibold text-primary">
        ← Tin tức
      </Link>
      <p className="mt-6 text-xs font-bold text-[#426895] uppercase">
        {post.tags.join(" · ")}
      </p>
      <h1 id="blog-post-title" className="mt-2 text-4xl font-bold leading-tight">
        {post.title}
      </h1>
      <p className="mt-4 text-lg text-muted-foreground">{post.excerpt}</p>
      <p className="mt-2 text-sm text-muted-foreground">
        {formatViewCount(post.viewCount ?? 0)} lượt xem
      </p>
      <div className="mt-10">
        <MarkdownArticle content={post.bodyMd} />
      </div>
      {post.ctaLabel && post.ctaHref ? (
        <p className="mt-8">
          <BlogPostCtaLink href={post.ctaHref}>{post.ctaLabel}</BlogPostCtaLink>
        </p>
      ) : null}
    </article>
  );
}