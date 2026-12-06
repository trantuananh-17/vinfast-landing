import { BlogPostForm } from "@/components/admin/blog-post-form";
import { requireAuth } from "@/lib/session";

export default async function NewBlogPostPage() {
  await requireAuth();
  return <BlogPostForm />;
}