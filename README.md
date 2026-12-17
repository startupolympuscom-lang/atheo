# Atheo

Atheo — a creator management and brand-partnership platform. Built with Next.js 16 (App Router), TypeScript, Tailwind CSS v4, and GSAP ScrollTrigger. The marketing site and `/platform` demo (localStorage-only, no backend) ship alongside a real, Postgres-backed foundation (auth, roles, onboarding, profiles) described below.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Other useful commands:

```bash
npm run lint     # ESLint
npx tsc --noEmit # type-check
npm run build    # production build
npm run start    # serve the production build
```

## Structure

```
src/
  app/                    routes — marketing site, /platform (demo), /pricing,
                          /onboarding (real), /admin (real), /signin
  components/
    brand/                AtheoLogo, AtheoMark, CornerPeel, ContinuousPath, CreatorFrame, MomentumArc
    layout/                Header, Footer, Section, PlaceholderShell
    sections/              the nine landing-page sections
    platform/              the localStorage demo's UI (PlatformShell, Dashboard widgets, etc.)
  db/
    schema.ts              Drizzle schema (Phase 1: roles, profiles, audit log)
    client.ts               lazy Drizzle/Neon client — build-safe without DATABASE_URL
    audit.ts, seed-roles.ts
  lib/
    auth-client.ts          browser-side Better Auth client
    auth-server.ts           server-side session lookup (forwards cookies to Better Auth)
    rbac.ts                  role lookup + requireRole() server-side gate
    validation/              zod schemas for onboarding forms
    data.ts, creators.ts, routes.ts, pricing-data.ts   typed content
scripts/
  generate-placeholder-portraits.mjs  regenerates the placeholder creator SVGs in public/creators
drizzle/
  0000_*.sql               generated migration — apply with `npm run db:migrate`
```

## Replacing placeholder content

- **Creator photography**: drop real images into `public/creators` and update the `src` paths in `src/lib/creators.ts`. Every portrait on the site is looked up from that one file.
- **Logo**: `src/components/brand/AtheoMark.tsx` holds the symbol's `<path>` data in isolation — swap it for a real vector export without touching `AtheoLogo.tsx` or any page.
- **Copy and stats**: all section copy lives in `src/lib/data.ts` as typed arrays/objects.

## The Creator's Path

The site's continuous coral-to-apricot line is built from small, section-scoped `ContinuousPath` SVG segments (not one document-spanning SVG). Each segment animates its `stroke-dasharray`/`stroke-dashoffset` via GSAP ScrollTrigger as its section scrolls into view, and falls back to a fully-drawn, static line when `prefers-reduced-motion` is set.

## Backend foundation (Phase 1)

A real Postgres backend lives alongside the demo: Drizzle ORM against Neon, server-side RBAC, and a signed-in onboarding flow that persists to the database (`/onboarding` → `/onboarding/brand` or `/onboarding/creator` → `/onboarding/complete`), plus a minimal `/admin` foundation page.

**This was written and schema-validated without live database access** (this environment can't reach `*.neon.tech`) — `drizzle-kit generate` was run locally to confirm the schema compiles and to produce `drizzle/0000_*.sql`, and every auth/RBAC code path was exercised against a running server, but nothing has been verified against an actual Postgres instance yet. Treat the steps below as the first real test.

### Migrations run automatically on deploy

`npm run build` has a `prebuild` step (`src/db/migrate-on-build.ts`) that runs the migrations and seeds the 4 base roles every time, before `next build`. If `DATABASE_URL` isn't set, it logs that and skips — builds without a database configured still succeed, same as always. If it *is* set and the migration genuinely fails, the build fails on purpose, rather than deploying app code against a schema it doesn't match.

So on Vercel: once `DATABASE_URL` is set in the project's env vars, **a normal redeploy is enough** — there's no separate manual step anymore.

### One-time setup (only needed for local dev, or to run things by hand)

1. **Get your connection string.** Neon console → your project (the same one `AUTH_URL`/`JWKS_URL` point at) → Connection Details → copy the pooled connection string.
2. **Set `DATABASE_URL`** in `.env.local` (and in Vercel's project env vars, matching environments) — see `.env.example`.
3. **Apply the schema by hand, if you want to** (redeploying does this automatically now):
   ```bash
   npm install
   npm run db:migrate     # applies drizzle/0000_*.sql
   npm run db:seed-roles  # inserts the 4 base roles (brand, creator, talent_manager, admin)
   ```
   (`npm run db:generate` regenerates migrations after you change `src/db/schema.ts`; `npm run db:studio` opens Drizzle's DB browser.)
4. **Confirm Better Auth's user table name.** `src/db/schema.ts`'s `userId` columns reference Neon's hosted Better Auth user by id, but aren't declared as SQL foreign keys — that table lives in the managed auth service, not this schema, and its exact name wasn't confirmed against a live database before this was written (conventionally `"user"`). Check it via `npm run db:studio` or `psql`, and add a real FK once confirmed if you'd like one.
5. **Promote your first admin.** There's deliberately no self-serve way to become an admin. After signing up once through `/signin`, find your user id (via Better Auth's own tables or session response) and run:
   ```sql
   insert into user_roles (user_id, role_id)
   select '<your-user-id>', id from roles where key = 'admin';
   ```

### What's real vs. what's still the demo

- **Real (Postgres-backed, server-side authorized):** sign-up/sign-in (Neon-hosted Better Auth), `/onboarding` role selection, brand profile creation, creator profile + first social account creation, `/admin`'s read-only account listing, audit log entries for profile creation/updates.
- **Still the localStorage demo, untouched in this pass:** everything under `/platform` (Dashboard, Brands marketplace, Creative Space, Media Kit, brand deals). These depend on entities Phase 1 doesn't build yet (campaigns, collaboration rooms, messaging, payments) — migrating them is Phase 2+ work, not something to half-wire now.
- **Interim simplifications, not final design:** avatar "upload" in the real flow doesn't exist yet (demo-only, still a data URL); roles are coarse (no granular `permissions` table yet); no organizations/multi-seat brand teams yet.

## Staff Space (`/staff`) — internal invoicing

Real, Postgres-backed tool for Atheo managers: a client database, a product/service catalog, and invoice generation.

- **⚠️ Not access-controlled yet.** Every page under `/staff` is reachable by anyone who has the URL — there's no role check like `/admin` has. Don't link to it publicly or share the URL until an auth gate is added (gating it behind `requireRole(["admin"])`, the same helper `/admin` already uses, is the natural next step).
- **Flow:** add a client at `/staff/clients` → add products/services (with description and price) at `/staff/products` → create an invoice at `/staff/invoices/new` by picking a client and line items from the catalog → the invoice document lives at `/staff/invoices/{id}`, print-formatted and ready to "Print / Save as PDF".
- **Reference numbers** are generated server-side as `ATH-{year}-{00001}`, sequential and unique (backed by a Postgres `serial` column — see the comment on `invoices.sequenceNumber` in `src/db/schema.ts`).
- **Company details** (name, company number, SIC code, registered address) are fixed in `src/lib/staff/company.ts`, not editable from the UI.
- **Stamp and signature images**: every invoice has a space for an authorized signature (always shown, if present) and one of two company stamps (the admin picks per invoice when creating it — "Stamp 1", "Stamp 2", or none). Drop the actual image files in to activate them — nothing else needs to change:
  - `public/brand/signature.png`
  - `public/brand/stamp-1.png`
  - `public/brand/stamp-2.png`

  Until a file exists, the invoice document simply omits that image (checked server-side via `existsSync`, so a missing file never shows as a broken image icon).
- **Schema:** `clients`, `products`, `invoices`, `invoice_items` (migration `drizzle/0001_windy_virginia_dare.sql`). `invoice_items.description`/`unit_price` are a snapshot taken at invoice time, so editing or deleting a product later never rewrites a past invoice (`ON DELETE SET NULL` on `invoice_items.product_id`); deleting a client with existing invoices is blocked (`ON DELETE RESTRICT` on `invoices.client_id`).
- **Verified against a real local Postgres** (this sandbox can't reach Neon) — both migrations apply cleanly, and the exact insert/update/delete flow each server action performs (including the two-step reference-number assignment, uniqueness, and the FK behaviors above) was run and passed directly against it. Not yet verified against the live Neon database.
