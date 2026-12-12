/**
 * Mock PDP hero theo slug — **chưa có cột DB**.
 * Khi chốt schema: chuyển vào `vehicles.pdp_content.hero` (xem docs/12-hero-tagline-db-pending.md).
 */
export type PdpHeroPreset = {
  logoImageSrc?: string;
  vehicleImageSrc?: string;
  vehicleImageDesktopSrc?: string;
  /** `pdp_content.hero.tagline` — hiển thị dưới banner + ảnh xe */
  tagline?: string;
};

const PRESETS: Record<string, PdpHeroPreset> = {
  "amio-s": {
    logoImageSrc: "/api/media/vehicles/pdp/highlights/6354ba6a-a0a6-4fa1-9cdb-3362fe5d2b80/hinh-anh-amio-s-hero-text-logo.webp",
    vehicleImageSrc:
      "/api/media/vehicles/pdp/highlights/56aa46f0-af94-464d-9258-3813028273d0/hinh-anh-vinfast-amio-s-hero-banner-mobile.webp",
    vehicleImageDesktopSrc:
      "/api/media/vehicles/pdp/highlights/f08a25de-6dcb-40c1-b7e0-1736229a8e58/hinh-anh-vinfast-amio-s-hero-banner-desktop.webp",
    tagline: "Siêu phẩm xe học đường",
  },
};

export function resolvePdpHeroPreset(slug: string): PdpHeroPreset | null {
  return PRESETS[slug] ?? null;
}