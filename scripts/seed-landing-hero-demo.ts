import "dotenv/config";
import { DEFAULT_HERO_SLIDES } from "../src/lib/landing-site-settings";
import { upsertLandingSiteSettings } from "../src/server/lib/landing-settings-db";

async function main() {
  const next = await upsertLandingSiteSettings({
    heroSlides: DEFAULT_HERO_SLIDES,
  });
  console.log(
    `[seed-hero-demo] ${next.heroSlides.length} slide(s):`,
    next.heroSlides.map((s) => s.imageSrc).join(", "),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});