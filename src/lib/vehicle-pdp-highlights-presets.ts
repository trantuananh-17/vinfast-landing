/**
 * Mock highlights carousel — chưa migration DB.
 * @see docs/vinfast-ebike-pdp/15-highlights-db-pending.md
 */

export type PdpHighlightSlideMock = {
  id: string;
  description: string;
  imageDesktopSrc: string;
  imageMobileSrc: string;
  sortOrder: number;
};

export type PdpHighlightsPreset = {
  sectionTitle: string;
  slides: PdpHighlightSlideMock[];
};

const AMIO_S_SLIDER_BASE = "/assets/e-scooter/amio-s";

function amioSliderSrc(index: number, variant: "desktop" | "mobile") {
  return `${AMIO_S_SLIDER_BASE}/hinh-anh-vinfast-amio-s-slider-content-${index}-${variant}.webp`;
}

const AMIO_S_HIGHLIGHTS: PdpHighlightsPreset = {
  sectionTitle: "Công nghệ Pin tiên tiến",
  slides: [
    {
      id: "slider-1",
      sortOrder: 1,
      description:
        "Màn hình LED color hiện đại, đem tới độ phân giải và tương phản cao, giúp hiển thị thông số rõ ràng, sống động.",
      imageDesktopSrc: amioSliderSrc(1, "desktop"),
      imageMobileSrc: amioSliderSrc(1, "mobile"),
    },
    {
      id: "slider-2",
      sortOrder: 2,
      description:
        "Cốp xe rộng rãi 12L phù hợp với nhu cầu sử dụng hàng ngày của học sinh.",
      imageDesktopSrc: amioSliderSrc(2, "desktop"),
      imageMobileSrc: amioSliderSrc(2, "mobile"),
    },
    {
      id: "slider-3",
      sortOrder: 3,
      description:
        "Pin đặt dưới sàn để chân, vị trí để chân sau tách rời giúp tư thế ngồi thư thái và thoải mái.",
      imageDesktopSrc: amioSliderSrc(3, "desktop"),
      imageMobileSrc: amioSliderSrc(3, "mobile"),
    },
    {
      id: "slider-4",
      sortOrder: 4,
      description:
        "Hệ thống giảm xóc với giảm chấn thủy lực, hỗ trợ xe di chuyển êm ái trên nhiều địa hình.",
      imageDesktopSrc: amioSliderSrc(4, "desktop"),
      imageMobileSrc: amioSliderSrc(4, "mobile"),
    },
    {
      id: "slider-5",
      sortOrder: 5,
      description:
        "Trang bị phanh cơ đảm bảo an toàn trên mọi hành trình.",
      imageDesktopSrc: amioSliderSrc(5, "desktop"),
      imageMobileSrc: amioSliderSrc(5, "mobile"),
    },
  ],
};

const BY_SLUG: Record<string, PdpHighlightsPreset> = {
  "amio-s": AMIO_S_HIGHLIGHTS,
};

export function resolvePdpHighlightsPreset(
  slug: string,
): PdpHighlightsPreset | null {
  return BY_SLUG[slug] ?? null;
}

export function emptyPdpHighlightsPreset(): PdpHighlightsPreset {
  return { sectionTitle: "", slides: [] };
}

export function sortPdpHighlightSlides(
  preset: PdpHighlightsPreset,
): PdpHighlightSlideMock[] {
  return [...preset.slides].sort((a, b) => a.sortOrder - b.sortOrder);
}