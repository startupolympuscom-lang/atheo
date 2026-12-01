import { pgTable, uuid, text, timestamp, integer, numeric, jsonb, boolean, unique, pgEnum } from "drizzle-orm/pg-core";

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

export const auditLogs = pgTable("audit_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorUserId: text("actor_user_id"),
  action: text("action").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  metadata: jsonb("metadata"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});
