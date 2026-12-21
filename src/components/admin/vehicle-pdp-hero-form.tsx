"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { useHydratedTabDraft } from "@/components/admin/vehicle-edit-draft";
import { ScopeImageUpload } from "@/components/admin/scope-image-upload";
import {
  FieldGroup,
  FormSection,
  VehicleEditTabShell,
  vehicleEditFooterButtonClass,
  adminInputClass,
} from "@/components/admin/vehicle-admin-form-ui";
import {
  clearAdminFieldError,
  scrollToFirstAdminFieldError,
  type AdminFieldErrors,
} from "@/lib/admin-form-field-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { adminApi } from "@/lib/admin-api";
import {
  DEFAULT_PDP_SKYLINE_DESKTOP_SRC,
  DEFAULT_PDP_SKYLINE_MOBILE_SRC,
} from "@/lib/vehicle-pdp-hero-defaults";
import type { PdpHeroContent } from "@/lib/vehicle-pdp-hero-presets";
import { resolvePdpHeroPreset } from "@/lib/vehicle-pdp-hero-presets";

type VehiclePdpHeroFormProps = {
  vehicleId: string;
  vehicleName: string;
  vehicleSlug: string;
  isPublished: boolean;
  initialHero: PdpHeroContent | null;
  dbReady: boolean;
};

function mergeInitialHero(
  slug: string,
  db: PdpHeroContent | null,
): PdpHeroContent {
  const preset = resolvePdpHeroPreset(slug);
  if (db?.vehicleImageSrc?.trim()) {
    return {
      tagline: db.tagline ?? "",
      vehicleImageSrc: db.vehicleImageSrc,
      vehicleImageDesktopSrc: db.vehicleImageDesktopSrc ?? "",
      skylineMobileSrc: db.skylineMobileSrc ?? "",
      skylineDesktopSrc: db.skylineDesktopSrc ?? "",
    };
  }
  if (preset) {
    return {
      tagline: preset.tagline ?? "",
      vehicleImageSrc: preset.vehicleImageSrc,
      vehicleImageDesktopSrc: preset.vehicleImageDesktopSrc ?? "",
      skylineMobileSrc: preset.skylineMobileSrc ?? "",
      skylineDesktopSrc: preset.skylineDesktopSrc ?? "",
    };
  }
  return {
    tagline: "",
    vehicleImageSrc: "",
    vehicleImageDesktopSrc: "",
    skylineMobileSrc: "",
    skylineDesktopSrc: "",
  };
}

export function VehiclePdpHeroForm({
  vehicleId,
  vehicleName,
  vehicleSlug,
  isPublished,
  initialHero,
  dbReady,
}: VehiclePdpHeroFormProps) {
  const seed = useMemo(
    () => mergeInitialHero(vehicleSlug, initialHero),
    [vehicleSlug, initialHero],
  );

  const [draft, setDraft] = useHydratedTabDraft("pdp-hero", () => ({
    hero: seed,
    savedFingerprint: JSON.stringify(seed),
  }));
  const { hero, savedFingerprint } = draft;
  const setHero = useCallback(
    (updater: (prev: PdpHeroContent) => PdpHeroContent) => {
      setDraft((current) => ({
        ...current,
        hero: updater(current.hero),
      }));
    },
    [setDraft],
  );

  const [pending, setPending] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AdminFieldErrors>({});
  const previewHref = `/xe/${vehicleSlug}`;
  const isDirty = JSON.stringify(hero) !== savedFingerprint;

  function validate(): boolean {
    const next: AdminFieldErrors = {};
    if (!hero.vehicleImageSrc.trim()) {
      next.vehicleImageSrc = "Tải ảnh xe ở giữa banner (mobile).";
    }
    setFieldErrors(next);
    if (Object.keys(next).length > 0) {
      queueMicrotask(() => scrollToFirstAdminFieldError());
      return false;
    }
    return true;
  }

  async function save() {
    if (!dbReady) {
      toast.error("Chạy pnpm db:migrate trước khi lưu.");
      return;
    }
    if (!validate()) return;
    setPending(true);
    try {
      await adminApi.put(`vehicles/${vehicleId}/pdp-hero`, {
        json: {
          tagline: hero.tagline?.trim() || null,
          vehicleImageSrc: hero.vehicleImageSrc.trim(),
          vehicleImageDesktopSrc: hero.vehicleImageDesktopSrc?.trim() || null,
          skylineMobileSrc: hero.skylineMobileSrc?.trim() || null,
          skylineDesktopSrc: hero.skylineDesktopSrc?.trim() || null,
        },
      });
      const fingerprint = JSON.stringify(hero);
      setDraft((current) => ({ ...current, savedFingerprint: fingerprint }));
      toast.success("Đã lưu banner đầu trang.");
    } catch {
      toast.error("Lưu thất bại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <VehicleEditTabShell
      vehicleId={vehicleId}
      vehicleName={vehicleName}
      isPublished={isPublished}
      previewHref={previewHref}
      dbReady={dbReady}
      isDirty={isDirty}
      footer={
        <Button
          type="button"
          className={vehicleEditFooterButtonClass}
          disabled={pending || !isDirty}
          onClick={() => void save()}
        >
          {pending ? "Đang lưu..." : "Lưu banner"}
        </Button>
      }
    >
      <FormSection title="Nền skyline (tuỳ chọn)">
        <p className="mb-3 text-sm text-muted-foreground">
          Để trống sẽ dùng nền mặc định (
          <code className="text-xs">{DEFAULT_PDP_SKYLINE_MOBILE_SRC}</code>
          ).
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <ScopeImageUpload
            mediaType="vehicle_pdp_hero"
            label="Nền mobile"
            previewSize="banner"
            value={hero.skylineMobileSrc?.trim() || null}
            onChange={(url) =>
              setHero((h) => ({ ...h, skylineMobileSrc: url }))
            }
          />
          <ScopeImageUpload
            mediaType="vehicle_pdp_hero"
            label="Nền desktop"
            previewSize="banner"
            value={hero.skylineDesktopSrc?.trim() || null}
            onChange={(url) =>
              setHero((h) => ({ ...h, skylineDesktopSrc: url }))
            }
          />
        </div>
      </FormSection>

      <FormSection title="Ảnh xe giữa banner">
        <div className="grid gap-4">
          <ScopeImageUpload
            mediaType="vehicle_pdp_hero"
            label="Ảnh xe giữa — mobile"
            required
            error={fieldErrors.vehicleImageSrc}
            previewSize="large"
            value={hero.vehicleImageSrc?.trim() || null}
            onChange={(url) => {
              setFieldErrors((e) => clearAdminFieldError(e, "vehicleImageSrc"));
              setHero((h) => ({ ...h, vehicleImageSrc: url }));
            }}
          />
          <ScopeImageUpload
            mediaType="vehicle_pdp_hero"
            label="Ảnh xe giữa — desktop (tuỳ chọn)"
            previewSize="large"
            value={hero.vehicleImageDesktopSrc?.trim() || null}
            onChange={(url) =>
              setHero((h) => ({ ...h, vehicleImageDesktopSrc: url }))
            }
          />
        </div>
      </FormSection>

      <FormSection title="Tagline">
        <FieldGroup label="Dòng chữ dưới hero" controlId="pdp-hero-tagline">
          <Input
            id="pdp-hero-tagline"
            value={hero.tagline ?? ""}
            onChange={(e) =>
              setHero((h) => ({ ...h, tagline: e.target.value }))
            }
            placeholder="Ví dụ: Siêu phẩm xe học đường"
            className={adminInputClass(false)}
          />
        </FieldGroup>
      </FormSection>
    </VehicleEditTabShell>
  );
}