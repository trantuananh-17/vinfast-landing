import { eq } from "drizzle-orm";
import { db, pool } from "../src/server/db/client";
import { vehicles } from "../src/server/db/schema";

const hero =
  "/assets/e-scooter/amio-s/hinh-anh-vinfast-amio-s-hero-banner-mobile.webp";

async function main() {
  const row = await db.query.vehicles.findFirst({
    where: eq(vehicles.slug, "amio-s"),
  });
  if (!row) {
    console.error("amio-s not found");
    process.exit(1);
  }
  const gallery = [...row.gallery];
  if (gallery[0]) {
    gallery[0] = { ...gallery[0], imageSrc: hero };
  }
  await db
    .update(vehicles)
    .set({ heroImageSrc: hero, gallery })
    .where(eq(vehicles.slug, "amio-s"));
  console.log("Updated amio-s hero_image_src and gallery[0]");
}

main()
  .then(() => pool.end())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });