import Link from "next/link";
import { FadeIn } from "@/components/motion/fade-in";
import type { BlogSummary } from "@/lib/landing-api";

export function NewsPreview({ posts }: { posts: BlogSummary[] }) {
  return (
    <section
      id="tintuc"
      className="mx-auto max-w-7xl scroll-mt-[calc(var(--site-header-offset,5.5rem)-var(--site-scroll-anchor-nudge))] px-4 py-14 sm:px-6 sm:py-16"
    >
      <FadeIn>
        <p className="text-xs font-extrabold tracking-[0.2em] text-primary uppercase">
          Tin tức & sự kiện
        </p>
        <h2 className="mt-2 text-3xl font-bold">Nhịp sống xanh cùng VinFast</h2>
      </FadeIn>
      <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        {posts.map((post, i) => (
          <FadeIn key={post.id} delay={i * 0.06}>
            <article className="rounded-lg border border-border p-5 transition hover:border-primary/40">
              {post.tags[0] && (
                <span className="text-xs font-bold tracking-wide text-[#426895] uppercase">
                  {post.tags[0]}
                </span>
              )}
              <h3 className="mt-2 text-lg leading-snug font-bold">
                <Link
                  href={`/tin-tuc/${post.slug}`}
                  className="hover:text-primary"
                >
                  {post.title}
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted-foreground">
                {post.excerpt}
              </p>
              <Link
                href={`/tin-tuc/${post.slug}`}
                className="mt-4 inline-block font-bold text-primary"
              >
                Đọc bài viết →
              </Link>
            </article>
          </FadeIn>
        ))}
      </div>
      <div className="mt-8">
        <Link href="/tin-tuc" className="font-bold text-primary underline">
          Xem tất cả tin tức
        </Link>
      </div>
    </section>
  );
}