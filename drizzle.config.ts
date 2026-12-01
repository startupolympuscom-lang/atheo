import { defineConfig } from "drizzle-kit";

// Loaded only by the drizzle-kit CLI (generate/push/migrate/studio), run
// from a machine that can reach Neon — never at app build or runtime.
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL must be set to run drizzle-kit commands. See .env.example.");
}

export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
  strict: true,
  verbose: true,
});
