/**
 * Seed PDP specs cho xe slug amio-s (nếu chưa có trong DB).
 * pnpm tsx scripts/seed-vehicle-pdp-specs.ts
 */
import { eq } from "drizzle-orm";
import { AMIO_S_PDP_SPECS } from "../src/lib/vehicle-pdp-specs-presets";
import { pool } from "../src/server/db/client";
import { vehicles } from "../src/server/db/schema";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "../src/server/db/schema";
import {
  loadVehiclePdpSpecs,
  replaceVehiclePdpSpecs,
} from "../src/server/lib/vehicle-pdp-specs-db";

async function main() {
  const db = drizzle(pool, { schema });
  const slug = "amio-s";
  const [vehicle] = await db
    .select()
    .from(vehicles)
    .where(eq(vehicles.slug, slug))
    .limit(1);

  if (!vehicle) {
    console.log(`Không tìm thấy xe slug="${slug}". Tạo xe trong admin trước.`);
    await pool.end();
    return;
  }

  const existing = await loadVehiclePdpSpecs(vehicle.id);
  if (existing && existing.groups.length > 0) {
    console.log(`Specs đã có cho ${vehicle.name} — bỏ qua.`);
    await pool.end();
    return;
  }

  const preset = {
    ...AMIO_S_PDP_SPECS,
    groups: AMIO_S_PDP_SPECS.groups.map((g) => ({
      ...g,
      id: crypto.randomUUID(),
      rows: g.rows.map((r) => ({ ...r, id: crypto.randomUUID() })),
    })),
  };

  await replaceVehiclePdpSpecs(vehicle.id, {
    ...preset,
    isPublished: false,
  });
  console.log(`Đã seed specs PDP cho ${vehicle.name} (${slug}).`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});