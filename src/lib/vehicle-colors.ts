export type VehicleColorVariant = {
  id: string;
  label: string;
  imageSrc: string;
  sort: number;
};

/** Mặc định hợp lệ trong gallery; nếu id cũ (đổi tên màu) thì lấy màu đầu. */
export function resolveDefaultColorId(
  variants: VehicleColorVariant[],
  defaultColorId?: string | null,
): string | null {
  if (variants.length === 0) return null;
  if (defaultColorId && variants.some((v) => v.id === defaultColorId)) {
    return defaultColorId;
  }
  return variants[0]?.id ?? null;
}

export function pickHeroImage(
  variants: VehicleColorVariant[],
  defaultColorId?: string | null,
): string | null {
  if (variants.length === 0) return null;
  const id = resolveDefaultColorId(variants, defaultColorId);
  if (id) {
    const found = variants.find((v) => v.id === id);
    if (found) return found.imageSrc;
  }
  return variants[0]?.imageSrc ?? null;
}