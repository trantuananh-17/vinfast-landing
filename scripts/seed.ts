import { db, pool } from "../src/server/db/client";
import { vehicles } from "../src/server/db/schema";
import { slugify } from "../src/server/lib/slug";
import {
  getPaletteEntry,
  inferVehicleColorKey,
} from "../src/lib/vehicle-color-palette";
import { listVehicleColorPalette } from "../src/server/lib/vehicle-color-palette-db";
import { upsertDefaultVehicleColorPalette } from "../src/server/lib/vehicle-color-palette-seed";
import {
  vehicleSeedCatalogue,
  vehicleSeedRows,
} from "./seed-vehicles-data";
import { seedAdminUser } from "./seed-admin";

const catalogOnly = new Set([
  "Flazz",
  "ZGoo",
  "Evo Grand",
  "Evo Grand Lite",
  "Evo Lite Neo",
  "Feliz 2025",
  "Vero X",
]);

async function seedVehicles() {
  const palette = await listVehicleColorPalette({ activeOnly: false });
  await db.delete(vehicles);
  let order = 0;
  for (const row of vehicleSeedRows) {
    const [name, priceWithBattery, priceRentBattery, category] = row;
    const cat = vehicleSeedCatalogue[name as keyof typeof vehicleSeedCatalogue];
    if (!cat) continue;
    const colorVariants = cat.photos.map((p, i) => {
      const colorKey =
        inferVehicleColorKey(palette, {
          label: p.label,
          id: slugify(p.label),
        }) ?? "xam-xi-mang";
      const entry = getPaletteEntry(palette, colorKey);
      const slugName = slugify(name);
      return {
        id: slugify(`vinfast-${slugName}-${i}-${slugify(p.label)}`),
        label: `VinFast ${name} màu ${entry?.name ?? "Màu"}`,
        imageSrc: `/${p.src}`,
        sort: i,
        colorCode: entry?.colorCode ?? "#9AA0A6",
        colorKey,
      };
    });
    const heroImageSrc = colorVariants[0]?.imageSrc ?? null;
    const defaultColorId = colorVariants[0]?.id ?? null;
    const specNote =
      name === "Amio S"
        ? "Amio S có bàn đạp, dùng pin LFP và phanh cơ. Hãng công bố tốc độ tối đa khoảng 25 km/h ở chế độ Sport với người lái 65 kg, quãng đường khoảng 65 km/lần sạc và công suất tối đa khoảng 800 W."
        : null;
    await db.insert(vehicles).values({
      name,
      slug: slugify(name),
      category,
      priceWithBattery: String(priceWithBattery),
      priceRentBattery:
        priceRentBattery != null ? String(priceRentBattery) : null,
      heroImageSrc,
      gallery: colorVariants,
      defaultColorId,
      vinfastSourceUrl: cat.source,
      specNote,
      catalogOnlyPriceLabel: catalogOnly.has(name),
      isPublished: true,
      sortOrder: order++,
    });
  }
  console.log(`Seeded ${vehicleSeedRows.length} vehicles.`);
}

async function main() {
  const paletteAdded = await upsertDefaultVehicleColorPalette();
  if (paletteAdded > 0) {
    console.log(`Bảng màu: đã thêm ${paletteAdded} màu mặc định.`);
  }
  await seedVehicles();
  if (process.env.SEED_ADMIN_SKIP === "true") {
    console.log("Seed done (admin skipped: SEED_ADMIN_SKIP=true).");
  } else {
    await seedAdminUser();
    console.log("Seed done (vehicles + admin).");
  }
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});