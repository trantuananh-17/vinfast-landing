import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogPostCtaLink } from "@/components/marketing/blog-post-cta-link";
import { BlogPostViewTracker } from "@/components/marketing/blog-post-view-tracker";
import { MarkdownArticle } from "@/lib/markdown";
import { getPublicBlogPost } from "@/lib/landing-api";
import { notFoundIfLandingMissing } from "@/lib/landing-not-found";

export const dynamic = "force-dynamic";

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
      <BlogPostViewTracker slug={slug} />
      <Link href="/tin-tuc" className="text-sm font-semibold text-primary">
        ← Tin tức
      </Link>
      <p className="mt-6 text-xs font-bold text-[#426895] uppercase">
        {post.tags.join(" · ")}
      </p>
      <h1 className="mt-2 text-4xl font-bold leading-tight">{post.title}</h1>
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