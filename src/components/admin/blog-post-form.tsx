"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  EntityContainer,
  EntityHeader,
} from "@/components/admin/entity-components";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  AdminLabeledField,
  adminInputClass,
} from "@/components/admin/admin-labeled-field";
import { BlogPostCtaFields } from "@/components/admin/blog/blog-post-cta-fields";
import { UnsavedChangesGuard } from "@/components/admin/unsaved-changes-guard";
import {
  clearAdminFieldError,
  scrollToFirstAdminFieldError,
  type AdminFieldErrors,
} from "@/lib/admin-form-field-errors";
import { cn } from "cn";
import { sanitizeArticleHtml } from "@/lib/article-content";
import {
  normalizeBlogCtaHref,
  splitBlogBodyCta,
  stripEmbeddedBlogCta,
} from "@/lib/blog-cta";
import { BLOG_CATEGORIES, type BlogCategory } from "@/lib/blog-blocks";
import {
  blogFormBodyFingerprint,
  createBlogFormSnapshot,
  snapshotsEqual,
} from "@/lib/blog-form-snapshot";
import {
  DEFAULT_BLOG_CTA_LABEL,
  DEFAULT_BLOG_LINK_HREF,
} from "@/lib/contact-link";
import { adminApi } from "@/lib/admin-api";

const WordBlogEditor = dynamic(
  () =>
    import("@/components/admin/blog/word-blog-editor").then(
      (m) => m.WordBlogEditor,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-[480px] w-full rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4">
        <Skeleton className="mb-3 h-9 w-full max-w-md" />
        <Skeleton className="mb-4 h-8 w-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-[92%]" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-[85%]" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-[78%]" />
        </div>
      </div>
    ),
  },
);

export function BlogPostForm({
  initial,
}: {
  initial?: {
    id?: string;
    title: string;
    excerpt: string;
    bodyMd: string;
    status: string;
    tags: string[];
    ctaLabel?: string | null;
    ctaHref?: string | null;
  };
}) {
  const router = useRouter();
  const initialCategory =
    (initial?.tags?.[0] as BlogCategory | undefined) ?? BLOG_CATEGORIES[0];

  const initialCta = useMemo(() => {
    const fromBody = splitBlogBodyCta(initial?.bodyMd ?? "");
    return {
      body: fromBody.body,
      label: DEFAULT_BLOG_CTA_LABEL,
      href: DEFAULT_BLOG_LINK_HREF,
    };
  }, [initial?.bodyMd]);

  const [meta, setMeta] = useState({
    title: initial?.title ?? "",
    excerpt: initial?.excerpt ?? "",
    status: initial?.status ?? "draft",
    category: initialCategory,
  });
  const [bodyHtml, setBodyHtml] = useState(initialCta.body);
  const ctaLabel = DEFAULT_BLOG_CTA_LABEL;
  const ctaHref = DEFAULT_BLOG_LINK_HREF;
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AdminFieldErrors>({});
  const editorBootRef = useRef(false);
  const [baseline, setBaseline] = useState(() =>
    createBlogFormSnapshot({
      title: initial?.title ?? "",
      excerpt: initial?.excerpt ?? "",
      status: initial?.status ?? "draft",
      category: initialCategory,
      bodyHtml: initialCta.body,
      ctaLabel: initialCta.label,
      ctaHref: initialCta.href,
    }),
  );

  const entityId = useMemo(
    () => initial?.id ?? (meta.title.slice(0, 40) || "bai-viet"),
    [initial?.id, meta.title],
  );

  const onEditorChange = useCallback((html: string) => {
    setBodyHtml(html);
    if (!editorBootRef.current) {
      editorBootRef.current = true;
      setBaseline((prev) => ({
        ...prev,
        body: blogFormBodyFingerprint(html),
      }));
    }
  }, []);

  const currentSnapshot = useMemo(
    () =>
      createBlogFormSnapshot({
        title: meta.title,
        excerpt: meta.excerpt,
        status: meta.status,
        category: meta.category,
        bodyHtml,
        ctaLabel,
        ctaHref,
      }),
    [meta, bodyHtml, ctaLabel, ctaHref],
  );

  const isDirty = !snapshotsEqual(currentSnapshot, baseline);

  function validateForm(): { ok: true; body: string } | { ok: false } {
    const next: AdminFieldErrors = {};
    if (!meta.title.trim()) {
      next.title = "Nhập tiêu đề hiển thị trên danh sách tin.";
    }
    if (!meta.excerpt.trim()) {
      next.excerpt = "Nhập mô tả ngắn.";
    }
    const cleaned = stripEmbeddedBlogCta(sanitizeArticleHtml(bodyHtml));
    if (!cleaned.replace(/<[^>]+>/g, "").trim()) {
      next.body = "Nhập nội dung bài viết.";
    }
    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      queueMicrotask(() => scrollToFirstAdminFieldError());
      return { ok: false };
    }
    return { ok: true, body: cleaned };
  }

  async function save() {
    const validated = validateForm();
    if (!validated.ok) return;

    const trimmedCtaLabel = DEFAULT_BLOG_CTA_LABEL;
    const normalizedCtaHref = normalizeBlogCtaHref(DEFAULT_BLOG_LINK_HREF);

    setPending(true);
    try {
      const payload = {
        title: meta.title.trim(),
        excerpt: meta.excerpt.trim(),
        bodyMd: validated.body,
        status: meta.status as "draft" | "published",
        tags: [meta.category],
        coverImageSrc: null,
        ctaLabel: trimmedCtaLabel,
        ctaHref: normalizedCtaHref,
      };
      if (initial?.id) {
        await adminApi.patch(`blog-posts/${initial.id}`, { json: payload });
      } else {
        await adminApi.post("blog-posts", { json: payload });
      }
      toast.success("Đã lưu");
      setFieldErrors({});
      setBaseline(
        createBlogFormSnapshot({
          title: meta.title.trim(),
          excerpt: meta.excerpt.trim(),
          status: meta.status,
          category: meta.category,
          bodyHtml: validated.body,
          ctaLabel: trimmedCtaLabel,
          ctaHref: normalizedCtaHref ?? "",
        }),
      );
      router.push("/admin/blog-posts");
    } catch {
      toast.error("Lưu thất bại");
    } finally {
      setPending(false);
    }
  }

  return (
    <UnsavedChangesGuard isDirty={isDirty} exitHref="/admin/blog-posts">
      {(requestLeave) => (
    <EntityContainer
      variant="plain"
      header={
        <EntityHeader
          title={initial?.id ? "Sửa bài viết" : "Viết bài mới"}
        />
      }
    >
      <div className="w-full space-y-6">
        <section className="grid gap-4 rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4 md:grid-cols-2 md:p-5">
          <AdminLabeledField
            className="md:col-span-2"
            label="Tiêu đề trên danh sách tin (khác với chữ trong bài)"
            required
            error={fieldErrors.title}
          >
            <Input
              className={adminInputClass(Boolean(fieldErrors.title))}
              value={meta.title}
              onChange={(e) => {
                setMeta((m) => ({ ...m, title: e.target.value }));
                setFieldErrors((err) => clearAdminFieldError(err, "title"));
              }}
            />
          </AdminLabeledField>
          <AdminLabeledField
            className="md:col-span-2"
            label="Mô tả ngắn"
            required
            error={fieldErrors.excerpt}
          >
            <Textarea
              className={cn(
                adminInputClass(Boolean(fieldErrors.excerpt)),
                "min-h-[4.5rem] resize-y",
              )}
              rows={2}
              value={meta.excerpt}
              onChange={(e) => {
                setMeta((m) => ({ ...m, excerpt: e.target.value }));
                setFieldErrors((err) => clearAdminFieldError(err, "excerpt"));
              }}
            />
          </AdminLabeledField>
          <div>
            <Label htmlFor="blog-post-category">Loại bài</Label>
            <Select
              value={meta.category}
              onValueChange={(category) =>
                setMeta((m) => ({
                  ...m,
                  category: category as BlogCategory,
                }))
              }
            >
              <SelectTrigger id="blog-post-category" className="mt-1 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BLOG_CATEGORIES.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="blog-post-status">Trạng thái</Label>
            <Select
              value={meta.status}
              onValueChange={(status) => setMeta((m) => ({ ...m, status }))}
            >
              <SelectTrigger id="blog-post-status" className="mt-1 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Nháp</SelectItem>
                <SelectItem value="published">Xuất bản</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </section>

        <section data-field-error={fieldErrors.body ? "true" : undefined}>
          <Label className="text-base font-semibold">
            Nội dung bài viết
            <span className="text-destructive" aria-hidden>
              {" "}
              *
            </span>
          </Label>
          <p className="mb-2 text-xs text-muted-foreground">
            Một khung soạn thảo duy nhất. Tiêu đề trong bài: tăng cỡ chữ + in đậm.
          </p>
          {fieldErrors.body ? (
            <p className="mb-2 text-sm text-destructive">{fieldErrors.body}</p>
          ) : null}
          <div
            className={cn(
              fieldErrors.body &&
                "rounded-lg ring-1 ring-destructive/40 ring-offset-1",
            )}
          >
            <WordBlogEditor
              initialHtml={initialCta.body}
              onChange={(html) => {
                onEditorChange(html);
                setFieldErrors((err) => clearAdminFieldError(err, "body"));
              }}
              uploadEntityId={entityId}
            />
          </div>
        </section>

        <BlogPostCtaFields />

        <div className="flex flex-wrap gap-2 border-t border-[#e8edf3] pt-4">
          <Button type="button" onClick={save} disabled={pending}>
            {pending ? "Đang lưu…" : "Lưu bài viết"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => requestLeave()}
          >
            Huỷ
          </Button>
        </div>
      </div>
    </EntityContainer>
      )}
    </UnsavedChangesGuard>
  );
}