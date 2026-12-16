import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Placeholder creator portraits are locally generated SVGs (see
    // scripts/generate-placeholder-portraits.mjs). Swap them for real
    // photography in public/creators and update src/lib/creators.ts —
    // no code changes needed elsewhere.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  // /api/auth/* used to be a declarative rewrite to Neon's hosted Better
  // Auth (AUTH_URL) here. It's now an explicit route handler instead —
  // see src/app/api/auth/[[...all]]/route.ts — because a plain rewrite
  // gave no control over header forwarding, and Neon's Auth API validates
  // the incoming Origin header against its trusted-domains list.
};

export default nextConfig;
