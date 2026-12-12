/**
 * Xóa toàn bộ dữ liệu app (giữ schema migration). Không giữ user/admin.
 */
import { pool } from "../src/server/db/client";

const TABLES = [
  "media_uploads",
  "cron_state",
  "vehicle_pdp_highlight_slides",
  "vehicle_pdp_highlights_meta",
  "vehicle_pdp_feature_items",
  "vehicle_pdp_features_meta",
  "vehicle_pdp_key_features",
  "vehicle_pdp_summary_meta",
  "vehicle_spec_notes",
  "vehicle_spec_rows",
  "vehicle_spec_groups",
  "vehicle_pdp_specs_meta",
  "contact_submissions",
  "rate_limits",
  "admin_audit_log",
  "blog_posts",
  "vehicles",
  "landing_settings",
  "landing_promo",
  "vehicle_color_palette",
  "session",
  "account",
  "verification",
  '"user"',
];

async function main() {
  await pool.query(`TRUNCATE TABLE ${TABLES.join(", ")} RESTART IDENTITY CASCADE`);
  console.log("Database cleared (schema unchanged).");
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});