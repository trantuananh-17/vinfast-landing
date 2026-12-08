/**
 * Mock product summary — chưa migration DB.
 * @see docs/vinfast-ebike-pdp/13-product-summary-db-pending.md
 */

import {
  DEFAULT_PDP_SUMMARY_IMAGE_FRAME,
  type PdpProductSummaryImages,
} from "@/lib/vehicle-pdp-summary-images";

export type PdpBatteryBadgeKind = "swap" | "dual";

export const PDP_BATTERY_BADGE_LABEL: Record<PdpBatteryBadgeKind, string> = {
  swap: "Xe đổi pin",
  dual: "Xe máy điện 02 pin",
};

/** Gợi ý enum admin (5–6 mẫu); mỗi xe chọn 3, điền value/unit. */
export type PdpKeyFeatureTemplateId =
  | "max_speed_sport"
  | "range_per_charge"
  | "max_power"
  | "range_dual_battery"
  | "charge_time"
  | "battery_warranty";

export type PdpKeyFeatureMock = {
  templateId?: PdpKeyFeatureTemplateId;
  value: string;
  unit: string;
  title: string;
};

export type PdpColorSwatchMock = {
  /** Mã màu (hex) — bắt buộc khi chốt DB */
  colorCode: string;
  /** Ảnh chấm màu — optional, thay cho hex */
  swatchImageSrc?: string;
};

/** Phần summary lưu DB (tiêu đề section + chỉ số + huy hiệu pin). */
export type VehiclePdpSummaryDbSlice = {
  sectionTitle: string;
  batteryBadge: PdpBatteryBadgeKind;
  keyFeatures: PdpKeyFeatureMock[];
};

export type PdpProductSummaryPreset = {
  sectionTitle?: string;
  batteryBadge: PdpBatteryBadgeKind;
  keyFeatures: PdpKeyFeatureMock[];
  /**
   * Khớp `colorVariants[].id` từ API; thiếu id → chỉ hiện label, swatch xám.
   */
  colorSwatchesByVariantId: Record<string, PdpColorSwatchMock>;
  images: PdpProductSummaryImages;
};

const AMIO_S_IMAGES: PdpProductSummaryImages = {
  themeImageSrc: "/assets/model-15-0.webp",
  frame: DEFAULT_PDP_SUMMARY_IMAGE_FRAME,
  colorImagesByVariantId: {
    "vinfast-amio-s-mau-do-tuoi": { imageSrc: "/assets/model-15-0.webp" },
    "vinfast-amio-s-mau-trang-ngoc-trai": {
      imageSrc: "/assets/model-15-1.webp",
    },
    "vinfast-amio-s-mau-xanh-ngoc": { imageSrc: "/assets/model-15-2.webp" },
    "vinfast-amio-s-mau-den-bong": { imageSrc: "/assets/model-15-3.webp" },
    "vinfast-amio-s-mau-xam-xi-mang": { imageSrc: "/assets/model-15-4.webp" },
  },
};

const AMIO_S_SUMMARY: PdpProductSummaryPreset = {
  batteryBadge: "swap",
  keyFeatures: [
    {
      templateId: "max_speed_sport",
      value: "~25",
      unit: "km/h",
      title: "Tốc độ tối đa (1 người 65 kg/Chế độ Sport)",
    },
    {
      templateId: "range_per_charge",
      value: "~65",
      unit: "km/1 lần sạc",
      title: "Quãng đường di chuyển",
    },
    {
      templateId: "max_power",
      value: "~800",
      unit: "W",
      title: "Công suất tối đa",
    },
  ],
  colorSwatchesByVariantId: {
    "vinfast-amio-s-mau-do-tuoi": { colorCode: "#E4002B" },
    "vinfast-amio-s-mau-trang-ngoc-trai": { colorCode: "#E8E8E8" },
    "vinfast-amio-s-mau-xanh-ngoc": { colorCode: "#8FBCBB" },
    "vinfast-amio-s-mau-den-bong": { colorCode: "#1A1A1A" },
    "vinfast-amio-s-mau-xam-xi-mang": { colorCode: "#9AA0A6" },
  },
  images: AMIO_S_IMAGES,
};

const PRESETS: Record<string, PdpProductSummaryPreset> = {
  "amio-s": AMIO_S_SUMMARY,
};

export function resolvePdpProductSummaryPreset(
  slug: string,
): PdpProductSummaryPreset | null {
  return PRESETS[slug] ?? null;
}