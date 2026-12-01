import { getDb } from "./client";
import { roles } from "./schema";

/**
 * Seeds the four Phase 1 roles. Safe to re-run (ON CONFLICT DO NOTHING).
 * Run with: npx tsx src/db/seed-roles.ts  (requires DATABASE_URL).
 */
const BASE_ROLES = [
  { key: "brand", label: "Brand" },
  { key: "creator", label: "Independent Creator" },
  { key: "talent_manager", label: "Atheo Talent Manager" },
  { key: "admin", label: "Atheo Administrator" },
];

async function main() {
  const db = getDb();
  await db.insert(roles).values(BASE_ROLES).onConflictDoNothing({ target: roles.key });
  console.log(`Seeded ${BASE_ROLES.length} roles (existing ones left untouched).`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
