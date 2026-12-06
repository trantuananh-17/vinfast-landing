import Link from "next/link";
import { FadeIn } from "@/components/motion/fade-in";
import { getPublicBlog } from "@/lib/landing-api";

export const revalidate = 60;

export default async function TinTucPage() {
  let items: Awaited<ReturnType<typeof getPublicBlog>>["items"] = [];
  try {
    const data = await getPublicBlog(24, 0);
    items = data.items;
  } catch {
    /* empty */
  }

  return (
    <section>
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <FadeIn>
          <p className="text-xs font-extrabold tracking-[0.2em] text-primary uppercase">
            Tin tức
          </p>
          <h1 className="mt-2 text-4xl font-bold">Tin tức & sự kiện</h1>
        </FadeIn>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {items.map((post) => (
            <article
              key={post.id}
              className="rounded-lg border border-border p-6 transition hover:border-primary/40"
            >
              <p className="text-xs font-bold text-[#426895] uppercase">
                {post.tags.join(" · ")}
              </p>
              <h2 className="mt-2 text-xl font-bold">
                <Link
                  href={`/tin-tuc/${post.slug}`}
                  className="hover:text-primary"
                >
                  {post.title}
                </Link>
              </h2>
              <p className="mt-2 text-muted-foreground">{post.excerpt}</p>
            </article>
          ))}
        </div>
        {items.length === 0 && (
          <p className="mt-8 text-muted-foreground">Chưa có bài viết.</p>
        )}
      </div>
    </section>
  );
}