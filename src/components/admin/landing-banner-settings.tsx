"use client";

import { Eye, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ScopeImageUpload } from "@/components/admin/scope-image-upload";
import {
  AdminLabeledField,
  adminInputClass,
} from "@/components/admin/admin-labeled-field";
import {
  EntityContainer,
  EntityHeader,
} from "@/components/admin/entity-components";
import { HeroPreviewModal } from "@/components/admin/hero-preview-modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "cn";
import {
  clearAdminFieldError,
  scrollToFirstAdminFieldError,
  type AdminFieldErrors,
} from "@/lib/admin-form-field-errors";
import { adminApi } from "@/lib/admin-api";
import type { HeroSlide, LandingSiteSettings } from "@/lib/landing-site-settings";
import {
  emptyHeroSlide,
  FULL_HERO_BANNER_SPEC,
  normalizeHeroSlide,
} from "@/lib/landing-site-settings";

function TextToggle({
  checked,
  onCheckedChange,
  label,
}: {
  checked: boolean;
  onCheckedChange: (value: boolean) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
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
      <span className="text-sm font-medium text-[#1a2332]">{label}</span>
    </div>
  );
}

export function LandingBannerSettings({
  initial,
}: {
  initial: LandingSiteSettings;
}) {
  const [slides, setSlides] = useState<HeroSlide[]>(
    initial.heroSlides.length > 0
      ? initial.heroSlides.map((s) => normalizeHeroSlide(s))
      : [emptyHeroSlide()],
  );
  const [pending, setPending] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AdminFieldErrors>({});

  function validate(): boolean {
    const next: AdminFieldErrors = {};
    if (slides.length === 0) {
      next._slides = "Thêm ít nhất một ảnh banner.";
    }
    slides.forEach((slide, index) => {
      if (!slide.imageSrc.trim()) {
        next[`slide-${index}-image`] = "Tải ảnh banner.";
      }
    });
    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      queueMicrotask(() => scrollToFirstAdminFieldError());
      return false;
    }
    return true;
  }

  async function save() {
    if (!validate()) return;
    setPending(true);
    try {
      await adminApi.put("landing-settings", {
        json: { heroSlides: slides },
      });
      toast.success("Đã lưu banner.");
      setFieldErrors({});
    } catch {
      toast.error("Không lưu được banner.");
    } finally {
      setPending(false);
    }
  }

  return (
    <EntityContainer
      variant="plain"
      header={
        <EntityHeader
          title="Banner trang chủ"
          trailing={
            <div className="flex flex-wrap items-center gap-2">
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
                {pending ? "Đang lưu…" : "Lưu banner"}
              </Button>
            </div>
          }
        />
      }
    >
      <div className="space-y-4">
        {slides.map((slide, index) => (
          <div
            key={index}
            className="rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4"
          >
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#1a2332]">
                Slide {index + 1}
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-destructive"
                disabled={slides.length <= 1}
                onClick={() =>
                  setSlides((rows) => rows.filter((_, i) => i !== index))
                }
              >
                <Trash2 className="mr-1 size-4" />
                Xóa
              </Button>
            </div>
            <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
              <div className="min-w-0 space-y-4">
                <AdminLabeledField label="Kiểu hiển thị">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant={slide.layout === "split" ? "default" : "outline"}
                      className={cn(
                        slide.layout !== "split" &&
                          "border-[#e8edf3] bg-white shadow-none",
                      )}
                      onClick={() =>
                        setSlides((rows) =>
                          rows.map((row, i) =>
                            i === index ? { ...row, layout: "split" } : row,
                          ),
                        )
                      }
                    >
                      Phông xanh + ảnh phải
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={slide.layout === "full" ? "default" : "outline"}
                      className={cn(
                        slide.layout !== "full" &&
                          "border-[#e8edf3] bg-white shadow-none",
                      )}
                      onClick={() =>
                        setSlides((rows) =>
                          rows.map((row, i) =>
                            i === index
                              ? { ...row, layout: "full", showText: false }
                              : row,
                          ),
                        )
                      }
                    >
                      Ảnh full màn
                    </Button>
                  </div>
                </AdminLabeledField>
                {slide.layout === "full" ? (
                  <p className="text-xs text-[#536278]">
                    Yêu cầu: {FULL_HERO_BANNER_SPEC.sizeLabel} (
                    {FULL_HERO_BANNER_SPEC.ratioLabel})
                  </p>
                ) : null}
                <ScopeImageUpload
                  scope="blog"
                  entityId="landing-hero"
                  label="Ảnh banner"
                  required
                  previewSize="banner"
                  error={fieldErrors[`slide-${index}-image`]}
                  value={slide.imageSrc.trim() || null}
                  onChange={(url) => {
                    setSlides((rows) =>
                      rows.map((row, i) =>
                        i === index ? { ...row, imageSrc: url } : row,
                      ),
                    );
                    setFieldErrors((err) =>
                      clearAdminFieldError(err, `slide-${index}-image`),
                    );
                  }}
                />
              </div>

              <div className="rounded-lg border border-[#e8edf3] bg-white p-4">
                <p className="text-sm font-medium text-[#1a2332]">Nội dung chữ</p>
                <div className="mt-3">
                  <TextToggle
                    checked={slide.showText}
                    onCheckedChange={(showText) =>
                      setSlides((rows) =>
                        rows.map((row, i) =>
                          i === index ? { ...row, showText } : row,
                        ),
                      )
                    }
                    label="Điền thêm chữ"
                  />
                </div>
                {slide.showText ? (
                  <div className="mt-4 space-y-4">
                    <AdminLabeledField label="Dòng nhỏ">
                      <Input
                        className={adminInputClass()}
                        value={slide.eyebrow}
                        onChange={(e) =>
                          setSlides((rows) =>
                            rows.map((row, i) =>
                              i === index
                                ? { ...row, eyebrow: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </AdminLabeledField>
                    <AdminLabeledField label="Tiêu đề">
                      <Textarea
                        className="min-h-[4.5rem] resize-y bg-white"
                        value={slide.title}
                        placeholder="Xuống dòng để xuống hàng"
                        onChange={(e) =>
                          setSlides((rows) =>
                            rows.map((row, i) =>
                              i === index
                                ? { ...row, title: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </AdminLabeledField>
                    <AdminLabeledField label="Chữ nút">
                      <Input
                        className={adminInputClass()}
                        value={slide.ctaLabel}
                        onChange={(e) =>
                          setSlides((rows) =>
                            rows.map((row, i) =>
                              i === index
                                ? { ...row, ctaLabel: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </AdminLabeledField>
                    <AdminLabeledField label="Link nút">
                      <Input
                        className={adminInputClass()}
                        value={slide.ctaHref}
                        onChange={(e) =>
                          setSlides((rows) =>
                            rows.map((row, i) =>
                              i === index
                                ? { ...row, ctaHref: e.target.value }
                                : row,
                            ),
                          )
                        }
                      />
                    </AdminLabeledField>
                  </div>
                ) : (
                  <p className="mt-3 text-xs leading-relaxed text-[#536278]">
                    Đang tắt — banner chỉ hiển thị ảnh. Bật công tắc để thêm dòng
                    nhỏ, tiêu đề và nút CTA.
                  </p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
      {fieldErrors._slides ? (
        <p className="mt-2 text-sm text-destructive">{fieldErrors._slides}</p>
      ) : null}
      <div className="mt-4">
        <Button
          type="button"
          variant="outline"
          onClick={() => setSlides((rows) => [...rows, emptyHeroSlide()])}
        >
          <Plus className="mr-1 size-4" />
          Thêm ảnh
        </Button>
      </div>
      <HeroPreviewModal
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        slides={slides}
      />
    </EntityContainer>
  );
}