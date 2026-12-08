/**
 * Seed / bổ sung bảng màu catalog (không ghi đè màu đã chỉnh trong admin).
 * pnpm db:seed-palette
 */
import { config } from "dotenv";

config({ path: ".env" });

import { pool } from "../src/server/db/client";
import { upsertDefaultVehicleColorPalette } from "../src/server/lib/vehicle-color-palette-seed";

export { upsertDefaultVehicleColorPalette as seedVehicleColorPalette };

async function main() {
  const inserted = await upsertDefaultVehicleColorPalette();
  await pool.end();
  console.log(`Bảng màu: thêm ${inserted} dòng mới (nếu key đã có thì bỏ qua).`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});