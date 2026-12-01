import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type Db = ReturnType<typeof drizzle<typeof schema>>;

let cached: Db | null | undefined;

/**
 * Lazily creates the Drizzle client on first use rather than at import
 * time, so pages/routes that never touch the database still build and
 * render fine without DATABASE_URL set (mirrors next.config.ts's AUTH_URL
 * guard). Throws only when something actually tries to query.
 */
export function getDb(): Db {
  if (cached === undefined) {
    const url = process.env.DATABASE_URL;
    cached = url ? drizzle(neon(url), { schema }) : null;
  }
  if (!cached) {
    throw new Error(
      "DATABASE_URL is not set. Add your Neon connection string (see .env.example) to use the database.",
    );
  }
  return cached;
}
