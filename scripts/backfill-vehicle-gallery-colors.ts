/**
 * Chuẩn hóa gallery tất cả xe theo bảng màu (colorKey, label, id, hex).
 * pnpm db:backfill-vehicle-colors
 */
import { config } from "dotenv";

config({ path: ".env" });

import { asc, eq } from "drizzle-orm";
import { inferVehicleColorKey } from "../src/lib/vehicle-color-palette";
import { pickHeroImage } from "../src/lib/vehicle-colors";
import { db, pool } from "../src/server/db/client";
import { vehicles } from "../src/server/db/schema";
import { listVehicleColorPalette } from "../src/server/lib/vehicle-color-palette-db";
import {
  materializeColorVariants,
  normalizeColorVariants,
  remapDefaultColorId,
} from "../src/server/lib/vehicle-colors";
import type { VehicleColorPaletteEntry } from "../src/lib/vehicle-color-palette";
import { upsertDefaultVehicleColorPalette } from "../src/server/lib/vehicle-color-palette-seed";

function assignDistinctColorKeys(
  normalized: ReturnType<typeof normalizeColorVariants>,
  palette: VehicleColorPaletteEntry[],
) {
  const active = palette.filter((p) => p.isActive !== false);
  const pool = active.length > 0 ? active : palette;
  const used = new Set<string>();

  return normalized.map((v, sort) => {
    let colorKey =
      v.colorKey ??
      inferVehicleColorKey(palette, {
        colorKey: v.colorKey,
        colorCode: v.colorCode,
        label: v.label,
        id: v.id,
      }) ??
      "xam-xi-mang";

    if (used.has(colorKey)) {
      const free = pool.find((p) => !used.has(p.key));
      if (free) colorKey = free.key;
    }
    used.add(colorKey);

    return {
      colorKey,
      imageSrc: v.imageSrc,
      sort: v.sort ?? sort,
    };
  });
}

async function main() {
  await upsertDefaultVehicleColorPalette();
  const palette = await listVehicleColorPalette({ activeOnly: false });
  if (palette.length === 0) {
    console.error("Không có màu trong DB. Chạy pnpm db:migrate trước.");
    await pool.end();
    process.exit(1);
  }

  const activePalette = palette.filter((p) => p.isActive !== false);
  const paletteForWrite =
    activePalette.length > 0 ? activePalette : palette;

  const rows = await db
    .select()
    .from(vehicles)
    .orderBy(asc(vehicles.sortOrder), asc(vehicles.name));

  let updated = 0;
  for (const row of rows) {
    const normalized = normalizeColorVariants(
      row.gallery,
      row.heroImageSrc,
      palette,
    );
    if (normalized.length === 0) continue;

    const prevDefault = normalized.find((v) => v.id === row.defaultColorId);
    const previousDefaultKey =
      prevDefault?.colorKey ??
      inferVehicleColorKey(palette, {
        id: row.defaultColorId,
        label: prevDefault?.label,
        colorCode: prevDefault?.colorCode,
      });

    const inputs = assignDistinctColorKeys(normalized, palette);

    try {
      const colorVariants = materializeColorVariants(
        row.name,
        row.slug,
        inputs,
        paletteForWrite,
      );
      const defaultColorId = remapDefaultColorId(
        colorVariants,
        row.defaultColorId,
        previousDefaultKey,
      );
      const heroImageSrc = pickHeroImage(colorVariants, defaultColorId);

      await db
        .update(vehicles)
        .set({
          gallery: colorVariants,
          defaultColorId,
          heroImageSrc,
          updatedAt: new Date(),
        })
        .where(eq(vehicles.id, row.id));

      updated += 1;
      console.log(`✓ ${row.name} (${row.slug}) — ${colorVariants.length} màu`);
    } catch (e) {
      console.warn(
        `✗ ${row.name}: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  await pool.end();
  console.log(`Xong: cập nhật ${updated}/${rows.length} xe.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});