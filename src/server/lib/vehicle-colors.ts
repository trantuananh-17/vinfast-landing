import type { VehicleColorVariant } from "@/lib/vehicle-colors";
import { slugify } from "@/server/lib/slug";

export function normalizeColorVariants(
  gallery: unknown,
  fallbackHero?: string | null,
): VehicleColorVariant[] {
  if (!Array.isArray(gallery) || gallery.length === 0) {
    if (fallbackHero) {
      return [
        {
          id: "mac-dinh",
          label: "Mặc định",
          imageSrc: fallbackHero,
          sort: 0,
        },
      ];
    }
    return [];
  }

  const first = gallery[0] as Record<string, unknown>;
  if (typeof first.imageSrc === "string" && typeof first.label === "string") {
    return (gallery as VehicleColorVariant[])
      .slice()
      .sort((a, b) => a.sort - b.sort);
  }

  return (gallery as { src: string; alt: string; sort: number }[])
    .map((item) => ({
      id: slugify(item.alt || item.src),
      label: item.alt || "Màu",
      imageSrc: item.src,
      sort: item.sort,
    }))
    .sort((a, b) => a.sort - b.sort);
}