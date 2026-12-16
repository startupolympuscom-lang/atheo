import { migrate } from "drizzle-orm/neon-http/migrator";
import { getDb } from "./client";
import { seedRoles } from "./seed-roles";

/**
 * Runs automatically before every build (see package.json's "prebuild"
 * script), so a plain `git push` / Vercel redeploy keeps the live schema
 * in sync without a manual migration step. A no-op when DATABASE_URL
 * isn't set, preserving the same build-without-a-database invariant as
 * src/db/client.ts (local dev without .env.local, CI, etc. still build
 * fine). A real failure here (migration error) fails the build on
 * purpose — better to stop the deploy than ship app code against a
 * schema it doesn't match.
 */
async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("[db] DATABASE_URL not set — skipping migration (expected without a database configured).");
    return;
  }

  console.log("[db] Running migrations…");
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
  console.log("[db] Migrations applied.");

  console.log("[db] Seeding base roles…");
  await seedRoles();
  console.log("[db] Roles seeded.");
}

main().catch((err) => {
  console.error("[db] Migration/seed step failed:", err);
  process.exit(1);
});
