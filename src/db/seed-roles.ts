import { getDb } from "./client";
import { roles } from "./schema";

/** Safe to re-run (ON CONFLICT DO NOTHING) — also called automatically from migrate-on-build.ts. */
export const BASE_ROLES = [
  { key: "brand", label: "Brand" },
  { key: "creator", label: "Independent Creator" },
  { key: "talent_manager", label: "Atheo Talent Manager" },
  { key: "admin", label: "Atheo Administrator" },
];

export async function seedRoles(): Promise<void> {
  const db = getDb();
  await db.insert(roles).values(BASE_ROLES).onConflictDoNothing({ target: roles.key });
}

// Lets `tsx src/db/seed-roles.ts` keep working standalone for manual/local use.
if (import.meta.url === `file://${process.argv[1]}`) {
  seedRoles()
    .then(() => {
      console.log(`Seeded ${BASE_ROLES.length} roles (existing ones left untouched).`);
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
