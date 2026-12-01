import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { roles, userRoles } from "@/db/schema";
import { requireServerSession, type SessionUser } from "./auth-server";

export type RoleKey = "brand" | "creator" | "admin" | "talent_manager";

export async function getUserRoleKeys(userId: string): Promise<RoleKey[]> {
  const db = getDb();
  const rows = await db
    .select({ key: roles.key })
    .from(userRoles)
    .innerJoin(roles, eq(userRoles.roleId, roles.id))
    .where(eq(userRoles.userId, userId));
  return rows.map((r) => r.key as RoleKey);
}

/** Idempotent — safe to call even if the user already has this role. */
export async function assignRole(userId: string, roleKey: RoleKey): Promise<void> {
  const db = getDb();
  const [role] = await db.select({ id: roles.id }).from(roles).where(eq(roles.key, roleKey)).limit(1);
  if (!role) {
    throw new Error(`Role "${roleKey}" is not seeded. Run \`npm run db:seed-roles\` first.`);
  }
  await db
    .insert(userRoles)
    .values({ userId, roleId: role.id })
    .onConflictDoNothing({ target: [userRoles.userId, userRoles.roleId] });
}

export interface AuthorizedContext {
  user: SessionUser;
  roles: RoleKey[];
}

/**
 * Throws "UNAUTHENTICATED" (no session) or "FORBIDDEN" (session exists but
 * lacks an allowed role) — callers decide how to surface those (redirect,
 * notFound(), an error UI, etc.). Never trust a client-side role check
 * alone; this is the server-side gate.
 */
export async function requireRole(allowed: RoleKey[]): Promise<AuthorizedContext> {
  const session = await requireServerSession();
  const userRoleKeys = await getUserRoleKeys(session.user.id);
  if (!userRoleKeys.some((r) => allowed.includes(r))) {
    throw new Error("FORBIDDEN");
  }
  return { user: session.user, roles: userRoleKeys };
}
