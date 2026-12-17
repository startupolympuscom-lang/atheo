import { pgTable, uuid, text, timestamp, integer, numeric, jsonb, boolean, unique, pgEnum, serial } from "drizzle-orm/pg-core";

/**
 * Phase 1 — Foundation schema.
 *
 * Identity lives outside this schema: authentication is Neon's hosted
 * Better Auth (see src/lib/auth-client.ts / src/lib/auth-server.ts), not a
 * table we define here. Every `userId` column below is that service's
 * user id (its default `user.id`, a text id) stored as plain `text` — not
 * a SQL foreign key, since that table isn't part of this Drizzle schema
 * and its exact name wasn't confirmed against a live database before
 * this was written (this sandbox cannot reach Neon). Once connected,
 * confirm the table name (conventionally "user") and consider adding a
 * real FK if your tooling supports cross-schema references cleanly.
 *
 * Deliberately out of scope for Phase 1 (left for later phases, not
 * silently dropped): multi-seat organizations/invitations, a granular
 * permissions/role_permissions table (coarse role checks are enough
 * until a feature actually needs finer-grained permissions), campaigns,
 * collaboration rooms, messaging, financials, and file storage (avatar
 * uploads are stored as data URLs in `creator_profiles.avatar_url` as an
 * interim measure, not real object storage).
 */

export const representationStatusEnum = pgEnum("representation_status", [
  "independent",
  "prospect",
  "invitation_sent",
  "under_review",
  "represented",
  "suspended",
  "terminated",
]);

export const socialPlatformEnum = pgEnum("social_platform", [
  "instagram",
  "tiktok",
  "youtube",
  "facebook",
  "linkedin",
  "x",
]);

// Two company stamps exist (see public/brand) — the admin picks one per
// invoice, or none. The signature is not a choice: it's fixed on every
// invoice document.
export const invoiceStampVariantEnum = pgEnum("invoice_stamp_variant", ["stamp_1", "stamp_2", "none"]);

export const roles = pgTable("roles", {
  id: uuid("id").defaultRandom().primaryKey(),
  key: text("key").notNull().unique(), // "brand" | "creator" | "admin" | "talent_manager"
  label: text("label").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const userRoles = pgTable(
  "user_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: text("user_id").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique("user_roles_user_role_unique").on(table.userId, table.roleId)],
);

export const brandProfiles = pgTable("brand_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().unique(),
  companyName: text("company_name").notNull(),
  website: text("website"),
  industry: text("industry"),
  country: text("country"),
  description: text("description"),
  logoUrl: text("logo_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const creatorProfiles = pgTable("creator_profiles", {
  id: uuid("id").defaultRandom().primaryKey(),
  userId: text("user_id").notNull().unique(),
  displayName: text("display_name").notNull(),
  bio: text("bio"),
  country: text("country"),
  city: text("city"),
  niches: jsonb("niches").$type<string[]>().notNull().default([]),
  avatarUrl: text("avatar_url"),
  representationStatus: representationStatusEnum("representation_status").notNull().default("independent"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const creatorSocialAccounts = pgTable(
  "creator_social_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    creatorProfileId: uuid("creator_profile_id")
      .notNull()
      .references(() => creatorProfiles.id, { onDelete: "cascade" }),
    platform: socialPlatformEnum("platform").notNull(),
    handle: text("handle").notNull(),
    // Self-reported until a verified analytics integration exists (Phase 2+).
    followerCount: integer("follower_count").notNull().default(0),
    followerCountSource: text("follower_count_source").notNull().default("self_reported"),
    engagementRate: numeric("engagement_rate", { precision: 5, scale: 2 }),
    verified: boolean("verified").notNull().default(false),
    statsUpdatedAt: timestamp("stats_updated_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [unique("creator_social_accounts_profile_platform_unique").on(table.creatorProfileId, table.platform)],
);

// --- Staff Space: internal invoicing (clients, a product/service catalog,
// and the invoices generated from them). Not yet access-controlled — every
// page under /staff is reachable by anyone until an auth gate is added
// (see README); keep that in mind before sharing a deployed link.

export const clients = pgTable("clients", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  companyName: text("company_name"),
  email: text("email"),
  phone: text("phone"),
  addressLine1: text("address_line1"),
  addressLine2: text("address_line2"),
  city: text("city"),
  postcode: text("postcode"),
  country: text("country").notNull().default("United Kingdom"),
  vatNumber: text("vat_number"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const products = pgTable("products", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: uuid("id").defaultRandom().primaryKey(),
  // Drives referenceNumber (e.g. "ATH-2026-00001") — kept as its own
  // monotonic column since referenceNumber itself has to stay nullable
  // for the brief window between insert and the follow-up update that
  // sets it (see createInvoice in staff/actions.ts).
  sequenceNumber: serial("sequence_number").notNull(),
  referenceNumber: text("reference_number").unique(),
  clientId: uuid("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "restrict" }),
  issueDate: timestamp("issue_date", { withTimezone: true }).defaultNow().notNull(),
  dueDate: timestamp("due_date", { withTimezone: true }),
  subtotal: numeric("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxRate: numeric("tax_rate", { precision: 5, scale: 2 }).notNull().default("0"),
  taxAmount: numeric("tax_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  total: numeric("total", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
  stampVariant: invoiceStampVariantEnum("stamp_variant").notNull().default("stamp_1"),
  createdByUserId: text("created_by_user_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const invoiceItems = pgTable("invoice_items", {
  id: uuid("id").defaultRandom().primaryKey(),
  invoiceId: uuid("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  productId: uuid("product_id").references(() => products.id, { onDelete: "set null" }),
  // Snapshot of the product's description at invoicing time, so a later
  // edit to the product catalog never rewrites a past invoice.
  description: text("description").notNull(),
  quantity: numeric("quantity", { precision: 10, scale: 2 }).notNull().default("1"),
  unitPrice: numeric("unit_price", { precision: 10, scale: 2 }).notNull(),
  lineTotal: numeric("line_total", { precision: 10, scale: 2 }).notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorUserId: text("actor_user_id"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
