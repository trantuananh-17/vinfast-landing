"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { EntityContainer } from "@/components/admin/entity-components";
import { PromoFormSkeleton } from "@/components/admin/promo-form-skeleton";
import { PromoPreviewModal } from "@/components/admin/promo-preview-modal";
import { PromoThemePicker } from "@/components/admin/promo-theme-picker";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "cn";
import {
  AdminLabeledField,
  adminInputClass,
} from "@/components/admin/admin-labeled-field";
import { adminApi } from "@/lib/admin-api";
import {
  clearAdminFieldError,
  scrollToFirstAdminFieldError,
  type AdminFieldErrors,
} from "@/lib/admin-form-field-errors";
import {
  DEFAULT_PROMO_THEME_ID,
  type PromoThemeId,
} from "@/lib/promo-themes";

type Promo = {
  dateLabel: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaHref: string;
  themeId: PromoThemeId;
  isActive: boolean;
};

const adminSectionClass =
  "rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4 md:p-5";

function PromoDisplayToggle({
  checked,
  onCheckedChange,
}: {
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors",
        checked ? "bg-primary" : "bg-[#c5cdd8]",
      )}
    >
      <span
        className={cn(
          "pointer-events-none absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform",
          checked && "translate-x-5",
        )}
      />
    </button>
  );
}

export function PromoForm() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "promo"],
    queryFn: () => adminApi.get("promo").json<Promo>(),
  });
  const [values, setValues] = useState<Promo | null>(null);
  const [pending, setPending] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AdminFieldErrors>({});

  useEffect(() => {
    if (data && !values) {
      setValues({
        ...data,
        themeId: data.themeId ?? DEFAULT_PROMO_THEME_ID,
      });
    }
  }, [data, values]);

  const form = values ?? data;

  function patch(partial: Partial<Promo>) {
    setValues((prev) => ({
      ...(prev ?? (form as Promo)),
      ...partial,
    }));
  }

  function validateForm(promo: Promo): boolean {
    const next: AdminFieldErrors = {};
    if (!promo.dateLabel.trim()) {
      next.dateLabel = "Nhập nhãn ngày / thời gian.";
    }
    if (!promo.title.trim()) {
      next.title = "Nhập tiêu đề.";
    }
    if (!promo.subtitle.trim()) {
      next.subtitle = "Nhập phụ đề.";
    }
    if (!promo.ctaLabel.trim()) {
      next.ctaLabel = "Nhập chữ nút CTA.";
    }
    const href = promo.ctaHref.trim();
    if (!href) {
      next.ctaHref = "Nhập liên kết CTA.";
    } else if (
      !href.startsWith("#") &&
      !href.startsWith("/") &&
      !/^https?:\/\//i.test(href)
    ) {
      next.ctaHref = "Link phải bắt đầu bằng /, # hoặc https://";
    }
    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      queueMicrotask(() => scrollToFirstAdminFieldError());
      return false;
    }
    return true;
  }

  async function save() {
    if (!form) return;
    if (!validateForm(form)) return;
    setPending(true);
    try {
      await adminApi.put("promo", { json: form });
      toast.success("Đã cập nhật ưu đãi");
      setFieldErrors({});
      qc.invalidateQueries({ queryKey: ["admin", "promo"] });
      setValues(form);
    } catch {
      toast.error("Lưu thất bại");
    } finally {
      setPending(false);
    }
  }

  if (isLoading || !form) {
    return <PromoFormSkeleton />;
  }

  return (
    <EntityContainer
      variant="plain"
      header={
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold md:text-xl">Banner ưu đãi</h1>
            <Badge variant={form.isActive ? "default" : "secondary"}>
              {form.isActive ? "Đang bật" : "Đang tắt"}
            </Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-lg border border-[#e8edf3] bg-[#fcfcfd] px-3 py-2">
              <PromoDisplayToggle
                checked={form.isActive}
                onCheckedChange={(isActive) => patch({ isActive })}
              />
              <span className="text-sm font-medium">Hiển thị ưu đãi</span>
            </div>
            <Button
              type="button"
              variant="outline"
              className="border-[#e8edf3] bg-white shadow-none"
              onClick={() => setPreviewOpen(true)}
            >
              <Eye className="size-4" />
              Xem trước
            </Button>
            <Button type="button" onClick={save} disabled={pending}>
              {pending ? "Đang lưu…" : "Lưu thay đổi"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="w-full space-y-6">
        <section className={adminSectionClass}>
          <p className="mb-4 text-sm font-medium">Nội dung banner</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-4">
              <AdminLabeledField
                label="Nhãn ngày / thời gian"
                required
                error={fieldErrors.dateLabel}
              >
                <Input
                  className={adminInputClass(Boolean(fieldErrors.dateLabel))}
                  value={form.dateLabel}
                  onChange={(e) => {
                    patch({ dateLabel: e.target.value });
                    setFieldErrors((err) =>
                      clearAdminFieldError(err, "dateLabel"),
                    );
                  }}
                  placeholder="06–20.12.2026"
                />
              </AdminLabeledField>
              <AdminLabeledField
                label="Tiêu đề"
                required
                error={fieldErrors.title}
              >
                <Input
                  className={adminInputClass(Boolean(fieldErrors.title))}
                  value={form.title}
                  onChange={(e) => {
                    patch({ title: e.target.value });
                    setFieldErrors((err) => clearAdminFieldError(err, "title"));
                  }}
                />
              </AdminLabeledField>
              <AdminLabeledField
                label="Phụ đề"
                required
                error={fieldErrors.subtitle}
              >
                <Input
                  className={adminInputClass(Boolean(fieldErrors.subtitle))}
                  value={form.subtitle}
                  onChange={(e) => {
                    patch({ subtitle: e.target.value });
                    setFieldErrors((err) =>
                      clearAdminFieldError(err, "subtitle"),
                    );
                  }}
                />
              </AdminLabeledField>
            </div>
            <div className="space-y-4">
              <AdminLabeledField
                label="Chữ nút (CTA)"
                required
                error={fieldErrors.ctaLabel}
              >
                <Input
                  className={adminInputClass(Boolean(fieldErrors.ctaLabel))}
                  value={form.ctaLabel}
                  onChange={(e) => {
                    patch({ ctaLabel: e.target.value });
                    setFieldErrors((err) =>
                      clearAdminFieldError(err, "ctaLabel"),
                    );
                  }}
                />
              </AdminLabeledField>
              <AdminLabeledField
                label="Liên kết CTA"
                required
                error={fieldErrors.ctaHref}
              >
                <Input
                  className={adminInputClass(Boolean(fieldErrors.ctaHref))}
                  value={form.ctaHref}
                  onChange={(e) => {
                    patch({ ctaHref: e.target.value });
                    setFieldErrors((err) =>
                      clearAdminFieldError(err, "ctaHref"),
                    );
                  }}
                  placeholder="#lienhe"
                />
              </AdminLabeledField>
            </div>
          </div>
        </section>

        <section className={adminSectionClass}>
          <p className="text-sm font-medium">Chọn banner</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Theme VinFast hoặc banner có ảnh nền (bộ mẫu Avada).
          </p>
          <div className="mt-4">
            <PromoThemePicker
              value={form.themeId}
              onChange={(themeId) => patch({ themeId })}
            />
          </div>
        </section>
      </div>

      <PromoPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        promo={form}
        isActive={form.isActive}
      />
    </EntityContainer>
  );
}