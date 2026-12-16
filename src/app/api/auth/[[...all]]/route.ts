import { NextRequest, NextResponse } from "next/server";

/**
 * Explicit proxy to Neon's hosted Better Auth (AUTH_URL), replacing a
 * declarative next.config.ts rewrite. A plain rewrite gives no control
 * or visibility over which headers survive the hop — in particular,
 * Neon's Auth API validates the incoming request's `Origin` header
 * against its trusted-domains list, and a rewrite that doesn't forward
 * it faithfully produces an origin/hostname rejection no amount of
 * trusted-domain configuration on Neon's side can fix. This forwards
 * every request header (Cookie included) and every response header
 * back, including each Set-Cookie value individually. Origin is set
 * explicitly rather than merely forwarded — see below.
 *
 * Kept same-origin from the browser's perspective (same as the rewrite
 * was) so Better Auth's session cookie is scoped to this app's own
 * domain — calling AUTH_URL directly from the browser would set that
 * cookie on Neon's domain instead, breaking server-side session lookups
 * on every other page.
 */
async function proxy(req: NextRequest, context: { params: Promise<{ all?: string[] }> }) {
  const authUrl = process.env.AUTH_URL;
  if (!authUrl) {
    return NextResponse.json({ error: "Auth is not configured." }, { status: 503 });
  }

  const { all } = await context.params;
  const path = all?.join("/") ?? "";
  const destination = `${authUrl}${path ? `/${path}` : ""}${req.nextUrl.search}`;

  const outgoingHeaders = new Headers(req.headers);
  outgoingHeaders.delete("host");
  outgoingHeaders.delete("content-length");
  // Browsers only send Origin on cross-origin and "unsafe"-method
  // requests — a plain same-origin GET (e.g. Better Auth's own
  // /get-session check on every page load) has none. Neon's hostname
  // validation has nothing to match in that case, so set it explicitly
  // from this request's own resolved origin rather than depend on
  // whatever the browser happened to include.
  outgoingHeaders.set("origin", req.nextUrl.origin);

  const hasBody = !["GET", "HEAD"].includes(req.method);

  const upstream = await fetch(destination, {
    method: req.method,
    headers: outgoingHeaders,
    body: hasBody ? await req.arrayBuffer() : undefined,
    redirect: "manual",
  });

  if (!upstream.ok) {
    // Visible in Vercel's runtime function logs. Neon's error JSON often
    // carries more detail (e.g. which hostname it rejected) than what
    // Better Auth's client surfaces to the browser as `error.message`.
    const bodyText = await upstream
      .clone()
      .text()
      .catch(() => "(couldn't read body)");
    console.error(
      `[auth-proxy] ${req.method} ${destination} -> ${upstream.status} ${upstream.statusText}`,
      `origin=${outgoingHeaders.get("origin") ?? "(none)"}`,
      `host=${outgoingHeaders.get("x-forwarded-host") ?? "(none)"}`,
      bodyText,
    );
  }

  const responseHeaders = new Headers(upstream.headers);
  responseHeaders.delete("content-encoding");
  responseHeaders.delete("content-length");
  responseHeaders.delete("set-cookie");

  const response = new NextResponse(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });

  for (const cookie of upstream.headers.getSetCookie()) {
    response.headers.append("set-cookie", cookie);
  }

  return response;
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
