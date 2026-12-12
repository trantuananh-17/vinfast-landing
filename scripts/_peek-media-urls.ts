import { pool } from "../src/server/db/client";

async function main() {
  const v = await pool.query(
    `SELECT name, hero_image_src, left(gallery::text, 200) as gallery FROM vehicles`,
  );
  console.log("=== vehicles ===");
  console.log(v.rows);

  const l = await pool.query(
    `SELECT left(hero_slides::text, 400) as slides, about_image_src FROM landing_settings`,
  );
  console.log("=== landing ===");
  console.log(l.rows);

  const b = await pool.query(
    `SELECT title, cover_image_src FROM blog_posts LIMIT 5`,
  );
  console.log("=== blog ===");
  console.log(b.rows);

  await pool.end();
}

main();