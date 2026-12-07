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
    logoImageSrc: "/assets/e-scooter/amio-s/hinh-anh-amio-s-hero-text-logo.webp",
    vehicleImageSrc:
      "/assets/e-scooter/amio-s/hinh-anh-vinfast-amio-s-hero-banner-mobile.webp",
    vehicleImageDesktopSrc:
      "/assets/e-scooter/amio-s/hinh-anh-vinfast-amio-s-hero-banner-desktop.webp",
    tagline: "Siêu phẩm xe học đường",
  },
};

export function resolvePdpHeroPreset(slug: string): PdpHeroPreset | null {
  return PRESETS[slug] ?? null;
}