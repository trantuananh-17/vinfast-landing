import { auth } from "../src/server/auth";
import { pool } from "../src/server/db/client";

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL ?? "admin@vinfast-vancanh.local";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "VinFast@Admin2026!";
  const name = "Admin VinFast";

  try {
    await auth.api.signInEmail({ body: { email, password } });
    console.log("Admin already exists, updating role...");
  } catch {
    try {
      await auth.api.signUpEmail({ body: { email, password, name } });
      console.log("Created admin user.");
    } catch (e) {
      console.error("Sign up failed. Set ALLOW_PUBLIC_SIGNUP=true or fix credentials.", e);
      process.exit(1);
    }
  }

  await pool.query(`UPDATE "user" SET role = 'admin' WHERE email = $1`, [email]);
  console.log(`Admin ready: ${email}`);
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});