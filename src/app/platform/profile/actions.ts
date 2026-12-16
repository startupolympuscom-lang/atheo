"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { brandProfiles, creatorProfiles, creatorSocialAccounts } from "@/db/schema";
import { logAudit } from "@/db/audit";
import { requireServerSession } from "@/lib/auth-server";
import {
  creatorProfileUpdateSchema,
  addSocialAccountSchema,
  brandProfileUpdateSchema,
  avatarUpdateSchema,
  type CreatorProfileUpdateInput,
  type AddSocialAccountInput,
  type BrandProfileUpdateInput,
} from "@/lib/validation/profile";

type ActionResult = { ok: true } | { ok: false; error: string };

async function currentUserId(): Promise<string | null> {
  try {
    const session = await requireServerSession();
    return session.user.id;
  } catch {
    return null;
  }
}

export async function updateMyCreatorProfile(input: CreatorProfileUpdateInput): Promise<ActionResult> {
  const parsed = creatorProfileUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "Please sign in first." };

  const db = getDb();
  const { displayName, bio, country, city, niches } = parsed.data;

  const result = await db
    .update(creatorProfiles)
    .set({ displayName, bio: bio || null, country, city: city || null, niches, updatedAt: new Date() })
    .where(eq(creatorProfiles.userId, userId))
    .returning({ id: creatorProfiles.id });

  if (result.length === 0) return { ok: false, error: "Profile not found. Complete onboarding first." };

  await logAudit({
    actorUserId: userId,
    action: "creator_profile.updated",
    entityType: "creator_profile",
    entityId: result[0].id,
  });

  return { ok: true };
}

export async function updateMyAvatar(avatarUrl: string): Promise<ActionResult> {
  const parsed = avatarUpdateSchema.safeParse({ avatarUrl });
  if (!parsed.success) return { ok: false, error: "That image couldn't be saved — try a smaller file." };

  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "Please sign in first." };

  const db = getDb();
  const result = await db
    .update(creatorProfiles)
    .set({ avatarUrl: parsed.data.avatarUrl, updatedAt: new Date() })
    .where(eq(creatorProfiles.userId, userId))
    .returning({ id: creatorProfiles.id });

  if (result.length === 0) return { ok: false, error: "Profile not found." };
  return { ok: true };
}

export async function addMySocialAccount(input: AddSocialAccountInput): Promise<ActionResult> {
  const parsed = addSocialAccountSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "Please sign in first." };

  const db = getDb();
  const [profile] = await db
    .select({ id: creatorProfiles.id })
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, userId))
    .limit(1);

  if (!profile) return { ok: false, error: "Profile not found. Complete onboarding first." };

  await db
    .insert(creatorSocialAccounts)
    .values({
      creatorProfileId: profile.id,
      platform: parsed.data.platform,
      handle: parsed.data.handle,
      followerCount: parsed.data.followerCount,
    })
    .onConflictDoUpdate({
      target: [creatorSocialAccounts.creatorProfileId, creatorSocialAccounts.platform],
      set: { handle: parsed.data.handle, followerCount: parsed.data.followerCount, statsUpdatedAt: new Date() },
    });

  await logAudit({
    actorUserId: userId,
    action: "creator_social_account.upserted",
    entityType: "creator_social_account",
    entityId: profile.id,
    metadata: { platform: parsed.data.platform },
  });

  return { ok: true };
}

export async function updateMyBrandProfile(input: BrandProfileUpdateInput): Promise<ActionResult> {
  const parsed = brandProfileUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const userId = await currentUserId();
  if (!userId) return { ok: false, error: "Please sign in first." };

  const db = getDb();
  const { companyName, website, industry, country, description } = parsed.data;

  const result = await db
    .update(brandProfiles)
    .set({
      companyName,
      website: website || null,
      industry: industry || null,
      country,
      description: description || null,
      updatedAt: new Date(),
    })
    .where(eq(brandProfiles.userId, userId))
    .returning({ id: brandProfiles.id });

  if (result.length === 0) return { ok: false, error: "Profile not found. Complete onboarding first." };

  await logAudit({
    actorUserId: userId,
    action: "brand_profile.updated",
    entityType: "brand_profile",
    entityId: result[0].id,
  });

  return { ok: true };
}
