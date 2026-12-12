import fs from "fs";
import path from "path";
import { db, pool } from "../src/server/db/client";
import {
  blogPosts,
  landingPromo,
  landingSettings,
  vehicles,
} from "../src/server/db/schema";
import {
  DEFAULT_LANDING_SITE_SETTINGS,
  type HeroSlide,
} from "../src/lib/landing-site-settings";

/** Luôn seed từ file local — migrate S3 chạy sau. */
const LANDING_HERO_SEED_ASSETS: HeroSlide[] = [
  {
    imageSrc: "/assets/hero/vinfast-1-5m-trieu-xe.jpg",
    eyebrow: "",
    title: "",
    ctaLabel: "",
    ctaHref: "",
    layout: "full",
    showText: false,
  },
  {
    imageSrc: "/assets/hero/khai-truong-van-canh.jpg",
    eyebrow: "",
    title: "",
    ctaLabel: "",
    ctaHref: "",
    layout: "full",
    showText: false,
  },
];
import { slugify } from "../src/server/lib/slug";
import {
  getPaletteEntry,
  inferVehicleColorKey,
} from "../src/lib/vehicle-color-palette";
import { listVehicleColorPalette } from "../src/server/lib/vehicle-color-palette-db";
import { blogSeedData } from "./seed-data";
import { upsertDefaultVehicleColorPalette } from "../src/server/lib/vehicle-color-palette-seed";

const catalogOnly = new Set([
  "Flazz",
  "ZGoo",
  "Evo Grand",
  "Evo Grand Lite",
  "Evo Lite Neo",
  "Feliz 2025",
  "Vero X",
]);

function loadLegacyData() {
  const html = fs.readFileSync(
    path.join(process.cwd(), "legacy/index.html"),
    "utf8",
  );
  const dataRaw = html.match(
    /const data = (\[[\s\S]*?\]);\s*\n\s*const catalogue/,
  )?.[1];
  const catalogueRaw = html.match(
    /const catalogue = (\{[\s\S]*\});\s*\n\s*data\.forEach/,
  )?.[1];
  if (!dataRaw || !catalogueRaw) {
    throw new Error("Could not parse legacy index.html");
  }
  // eslint-disable-next-line no-eval
  const data = eval(dataRaw) as Array<
    [string, number, number | null, string, string?]
  >;
  const catalogue = JSON.parse(catalogueRaw) as Record<
    string,
    { photos: { src: string; label: string }[]; source: string }
  >;
  return { data, catalogue };
}

async function seedVehicles() {
  const { data, catalogue } = loadLegacyData();
  const palette = await listVehicleColorPalette({ activeOnly: false });
  await db.delete(vehicles);
  let order = 0;
  for (const row of data) {
    const [name, priceWithBattery, priceRentBattery, category] = row;
    const cat = catalogue[name];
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
  console.log(`Seeded ${data.length} vehicles.`);
}

async function seedBlog() {
  await db.delete(blogPosts);
  for (const post of blogSeedData) {
    const { publishedAt, ...rest } = post;
    await db.insert(blogPosts).values({
      ...rest,
      status: "published",
      publishedAt: publishedAt ? new Date(publishedAt) : new Date("2026-12-04"),
    });
  }
  console.log(`Seeded ${blogSeedData.length} blog posts.`);
}

async function seedLandingSettings() {
  const d = DEFAULT_LANDING_SITE_SETTINGS;
  await db
    .insert(landingSettings)
    .values({
      id: "default",
      heroSlides: LANDING_HERO_SEED_ASSETS,
      aboutEyebrow: d.aboutEyebrow,
      aboutTitle: d.aboutTitle,
      aboutBody: d.aboutBody,
      aboutImageSrc: d.aboutImageSrc,
      addressLine: d.addressLine,
      mapsUrl: d.mapsUrl,
      mapsCtaLabel: d.mapsCtaLabel,
      phone: d.phone,
      email: d.email,
      socialLinks: d.socialLinks,
    })
    .onConflictDoUpdate({
      target: landingSettings.id,
      set: {
        heroSlides: LANDING_HERO_SEED_ASSETS,
        aboutEyebrow: d.aboutEyebrow,
        aboutTitle: d.aboutTitle,
        aboutBody: d.aboutBody,
        aboutImageSrc: d.aboutImageSrc,
        addressLine: d.addressLine,
        mapsUrl: d.mapsUrl,
        mapsCtaLabel: d.mapsCtaLabel,
        phone: d.phone,
        email: d.email,
        socialLinks: d.socialLinks,
        updatedAt: new Date(),
      },
    });
  console.log("Seeded landing_settings (banner + liên hệ mặc định).");
}

async function seedPromo() {
  await db
    .insert(landingPromo)
    .values({
      id: "default",
      dateLabel: "06–20.12.2026",
      title: "Tuần lễ khai trương VinFast Vân Canh",
      subtitle: "Mũ bảo hiểm · Áo mưa · Quà tặng khai trương",
      ctaLabel: "Tìm hiểu ưu đãi",
      ctaHref: "#lienhe",
      themeId: "vinfast-sky",
      isActive: true,
    })
    .onConflictDoNothing();
}

async function main() {
  const paletteAdded = await upsertDefaultVehicleColorPalette();
  if (paletteAdded > 0) {
    console.log(`Bảng màu: đã thêm ${paletteAdded} màu mặc định.`);
  }
  await seedPromo();
  await seedLandingSettings();
  await seedVehicles();
  await seedBlog();
  const adminEmail = process.env.SEED_ADMIN_EMAIL ?? "admin@vinfast-vancanh.local";
  console.log(
    `Seed done. Create admin via: curl -X POST ${process.env.APP_URL ?? "http://localhost:3000"}/api/auth/sign-up/email -d '{"email":"${adminEmail}","password":"...","name":"Admin"}' (set ALLOW_PUBLIC_SIGNUP=true once) or use better-auth CLI.`,
  );
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});