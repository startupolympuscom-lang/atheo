import { headers } from "next/headers";

export interface SessionUser {
  id: string;
  email: string;
  name: string | null;
}

export interface ServerSession {
  user: SessionUser;
}

/**
 * Server-side session lookup. Better Auth here is Neon's hosted/managed
 * instance (see src/lib/auth-client.ts) — there's no local `betterAuth()`
 * server instance in this app to call `auth.api.getSession()` on directly.
 * Instead this forwards the incoming request's cookies to Better Auth's
 * own `/get-session` endpoint (proxied through next.config.ts's rewrite
 * to AUTH_URL), the documented pattern for a client-only / hosted setup.
 */
export async function getServerSession(): Promise<ServerSession | null> {
  if (!process.env.AUTH_URL) return null;

  const incoming = await headers();
  const cookie = incoming.get("cookie");
  if (!cookie) return null;

  try {
    const res = await fetch(`${process.env.AUTH_URL}/get-session`, {
      headers: { cookie },
      cache: "no-store",
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { user?: { id: string; email: string; name?: string | null } } | null;
    if (!data?.user) return null;

    return { user: { id: data.user.id, email: data.user.email, name: data.user.name ?? null } };
  } catch {
    return null;
  }
}

export async function requireServerSession(): Promise<ServerSession> {
  const session = await getServerSession();
  if (!session) throw new Error("UNAUTHENTICATED");
  return session;
}
