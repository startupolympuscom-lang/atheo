"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { brandProfiles, creatorProfiles, creatorSocialAccounts } from "@/db/schema";
import { logAudit } from "@/db/audit";
import { assignRole } from "@/lib/rbac";
import { requireServerSession } from "@/lib/auth-server";
import {
  brandOnboardingSchema,
  creatorOnboardingSchema,
  type BrandOnboardingInput,
  type CreatorOnboardingInput,
} from "@/lib/validation/onboarding";

type ActionResult = { ok: true } | { ok: false; error: string };

export async function submitBrandOnboarding(input: BrandOnboardingInput): Promise<ActionResult> {
  const parsed = brandOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  let session;
  try {
    session = await requireServerSession();
  } catch {
    return { ok: false, error: "Please sign in first." };
  }

  const db = getDb();
  const { companyName, website, industry, country, description } = parsed.data;

  const existing = await db
    .select({ id: brandProfiles.id })
    .from(brandProfiles)
    .where(eq(brandProfiles.userId, session.user.id))
    .limit(1);

  if (existing.length > 0) {
    await db
      .update(brandProfiles)
      .set({
        companyName,
        website: website || null,
        industry: industry || null,
        country,
        description: description || null,
        updatedAt: new Date(),
      })
      .where(eq(brandProfiles.userId, session.user.id));
  } else {
    await db.insert(brandProfiles).values({
      userId: session.user.id,
      companyName,
      website: website || null,
      industry: industry || null,
      country,
      description: description || null,
    });
  }

  await assignRole(session.user.id, "brand");
  await logAudit({
    actorUserId: session.user.id,
    action: existing.length > 0 ? "brand_profile.updated" : "brand_profile.created",
    entityType: "brand_profile",
    entityId: session.user.id,
  });

  return { ok: true };
}

export async function submitCreatorOnboarding(input: CreatorOnboardingInput): Promise<ActionResult> {
  const parsed = creatorOnboardingSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  }

  let session;
  try {
    session = await requireServerSession();
  } catch {
    return { ok: false, error: "Please sign in first." };
  }

  const db = getDb();
  const { displayName, bio, country, city, niches, socialPlatform, socialHandle, socialFollowers } = parsed.data;

  const existing = await db
    .select({ id: creatorProfiles.id })
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, session.user.id))
    .limit(1);

  let creatorProfileId: string;

  if (existing.length > 0) {
    creatorProfileId = existing[0].id;
    await db
      .update(creatorProfiles)
      .set({
        displayName,
        bio: bio || null,
        country,
        city: city || null,
        niches,
        updatedAt: new Date(),
      })
      .where(eq(creatorProfiles.id, creatorProfileId));
  } else {
    const [created] = await db
      .insert(creatorProfiles)
      .values({
        userId: session.user.id,
        displayName,
        bio: bio || null,
        country,
        city: city || null,
        niches,
      })
      .returning({ id: creatorProfiles.id });
    creatorProfileId = created.id;
  }

  await db
    .insert(creatorSocialAccounts)
    .values({
      creatorProfileId,
      platform: socialPlatform,
      handle: socialHandle,
      followerCount: socialFollowers,
    })
    .onConflictDoUpdate({
      target: [creatorSocialAccounts.creatorProfileId, creatorSocialAccounts.platform],
      set: { handle: socialHandle, followerCount: socialFollowers, statsUpdatedAt: new Date() },
    });

  await assignRole(session.user.id, "creator");
  await logAudit({
    actorUserId: session.user.id,
    action: existing.length > 0 ? "creator_profile.updated" : "creator_profile.created",
    entityType: "creator_profile",
    entityId: creatorProfileId,
  });

  return { ok: true };
}
