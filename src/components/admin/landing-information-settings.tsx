"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  AdminLabeledField,
  adminInputClass,
} from "@/components/admin/admin-labeled-field";
import {
  EntityContainer,
  EntityHeader,
} from "@/components/admin/entity-components";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  clearAdminFieldError,
  scrollToFirstAdminFieldError,
  type AdminFieldErrors,
} from "@/lib/admin-form-field-errors";
import { adminApi } from "@/lib/admin-api";
import type { LandingSiteSettings, SocialLinks } from "@/lib/landing-site-settings";

const SOCIAL_FIELDS: { key: keyof SocialLinks; label: string }[] = [
  { key: "facebook", label: "Facebook" },
  { key: "youtube", label: "YouTube" },
  { key: "tiktok", label: "TikTok" },
  { key: "discord", label: "Discord" },
  { key: "instagram", label: "Instagram" },
  { key: "zalo", label: "Zalo" },
];

export function LandingInformationSettings({
  initial,
}: {
  initial: LandingSiteSettings;
}) {
  const [form, setForm] = useState({
    aboutEyebrow: initial.aboutEyebrow,
    aboutTitle: initial.aboutTitle,
    aboutBody: initial.aboutBody,
    addressLine: initial.addressLine,
    mapsUrl: initial.mapsUrl,
    mapsCtaLabel: initial.mapsCtaLabel,
    phone: initial.phone ?? "",
    email: initial.email ?? "",
    socialLinks: { ...initial.socialLinks },
  });
  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AdminFieldErrors>({});

  function validate(): boolean {
    const next: AdminFieldErrors = {};
    if (!form.aboutTitle.trim()) next.aboutTitle = "Nhập tiêu đề giới thiệu.";
    if (!form.aboutBody.trim()) next.aboutBody = "Nhập nội dung giới thiệu.";
    if (!form.addressLine.trim()) next.addressLine = "Nhập địa chỉ.";
    if (!form.mapsUrl.trim()) next.mapsUrl = "Nhập link Google Maps.";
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
        json: {
          ...form,
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          aboutImageSrc: null,
        },
      });
      toast.success("Đã lưu thông tin đại lý.");
      setFieldErrors({});
    } catch {
      toast.error("Không lưu được.");
    } finally {
      setPending(false);
    }
  }

  return (
    <EntityContainer
      variant="plain"
      header={<EntityHeader title="Cài đặt — Thông tin đại lý" />}
    >
      <p className="mb-4 text-sm text-[#536278]">
        Hiển thị trên khối giới thiệu (trang chủ), liên hệ, chân trang và mạng xã
        hội.
      </p>
      <div className="space-y-6">
        <section className="rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4 md:p-5">
          <h2 className="mb-4 text-sm font-semibold">Giới thiệu (About)</h2>
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <AdminLabeledField label="Dòng nhỏ" error={fieldErrors.aboutEyebrow}>
                <Input
                  className={adminInputClass()}
                  value={form.aboutEyebrow}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, aboutEyebrow: e.target.value }))
                  }
                />
              </AdminLabeledField>
              <AdminLabeledField
                label="Tiêu đề"
                required
                error={fieldErrors.aboutTitle}
              >
                <Input
                  className={adminInputClass(Boolean(fieldErrors.aboutTitle))}
                  value={form.aboutTitle}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, aboutTitle: e.target.value }));
                    setFieldErrors((err) =>
                      clearAdminFieldError(err, "aboutTitle"),
                    );
                  }}
                />
              </AdminLabeledField>
            </div>
            <AdminLabeledField
              label="Nội dung (mỗi đoạn cách nhau một dòng trống)"
              required
              error={fieldErrors.aboutBody}
            >
              <Textarea
                className="min-h-[10rem] w-full resize-y bg-white"
                value={form.aboutBody}
                onChange={(e) => {
                  setForm((f) => ({ ...f, aboutBody: e.target.value }));
                  setFieldErrors((err) =>
                    clearAdminFieldError(err, "aboutBody"),
                  );
                }}
              />
            </AdminLabeledField>
          </div>
        </section>

        <section className="rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4 md:p-5">
          <h2 className="mb-4 text-sm font-semibold">Liên hệ & bản đồ</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <AdminLabeledField
              label="Địa chỉ"
              required
              error={fieldErrors.addressLine}
              className="sm:col-span-2"
            >
              <Textarea
                className="min-h-[3.5rem] resize-y bg-white"
                value={form.addressLine}
                onChange={(e) => {
                  setForm((f) => ({ ...f, addressLine: e.target.value }));
                  setFieldErrors((err) =>
                    clearAdminFieldError(err, "addressLine"),
                  );
                }}
              />
            </AdminLabeledField>
            <AdminLabeledField
              label="Link Google Maps"
              required
              error={fieldErrors.mapsUrl}
              className="sm:col-span-2"
            >
              <Input
                className={adminInputClass(Boolean(fieldErrors.mapsUrl))}
                value={form.mapsUrl}
                onChange={(e) => {
                  setForm((f) => ({ ...f, mapsUrl: e.target.value }));
                  setFieldErrors((err) => clearAdminFieldError(err, "mapsUrl"));
                }}
                placeholder="https://www.google.com/maps/search/?api=1&query=..."
              />
              <p className="mt-1 text-xs text-[#536278]">
                Dùng cho nút chỉ đường và nhúng bản đồ ở mục Ghé thăm showroom. Có
                thể dán link tìm kiếm, địa điểm hoặc URL embed (/maps/embed/…).
              </p>
            </AdminLabeledField>
            <AdminLabeledField label="Chữ nút bản đồ">
              <Input
                className={adminInputClass()}
                value={form.mapsCtaLabel}
                onChange={(e) =>
                  setForm((f) => ({ ...f, mapsCtaLabel: e.target.value }))
                }
              />
            </AdminLabeledField>
            <AdminLabeledField label="Số điện thoại">
              <Input
                className={adminInputClass()}
                value={form.phone}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phone: e.target.value }))
                }
              />
            </AdminLabeledField>
            <AdminLabeledField label="Email">
              <Input
                type="email"
                className={adminInputClass()}
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
              />
            </AdminLabeledField>
          </div>
        </section>

        <section className="rounded-lg border border-[#e8edf3] bg-[#fcfcfd] p-4 md:p-5">
          <h2 className="mb-4 text-sm font-semibold">Mạng xã hội</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {SOCIAL_FIELDS.map(({ key, label }) => (
              <AdminLabeledField key={key} label={label}>
                <Input
                  className={adminInputClass()}
                  value={form.socialLinks[key] ?? ""}
                  placeholder="youtube.com/… hoặc https://…"
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      socialLinks: {
                        ...f.socialLinks,
                        [key]: e.target.value,
                      },
                    }))
                  }
                />
              </AdminLabeledField>
            ))}
          </div>
        </section>
      </div>
      <div className="mt-6">
        <Button type="button" onClick={save} disabled={pending}>
          {pending ? "Đang lưu…" : "Lưu thông tin"}
        </Button>
      </div>
    </EntityContainer>
  );
}