import { z } from "zod";
import { NICHE_OPTIONS, SOCIAL_PLATFORMS } from "./onboarding";

export const creatorProfileUpdateSchema = z.object({
  displayName: z.string().trim().min(2, "Display name is required").max(120),
  bio: z.string().trim().max(2000).optional().or(z.literal("")),
  country: z.string().trim().min(2, "Country is required").max(120),
  city: z.string().trim().max(120).optional().or(z.literal("")),
  niches: z.array(z.enum(NICHE_OPTIONS)).min(1, "Pick at least one niche").max(6),
});

export type CreatorProfileUpdateInput = z.infer<typeof creatorProfileUpdateSchema>;

export const addSocialAccountSchema = z.object({
  platform: z.enum(SOCIAL_PLATFORMS),
  handle: z.string().trim().min(1, "Handle is required").max(120),
  followerCount: z.number().int().min(0).max(1_000_000_000),
});

export type AddSocialAccountInput = z.infer<typeof addSocialAccountSchema>;

export const brandProfileUpdateSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(200),
  website: z.string().trim().max(300).optional().or(z.literal("")),
  industry: z.string().trim().max(120).optional().or(z.literal("")),
  country: z.string().trim().min(2, "Country is required").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type BrandProfileUpdateInput = z.infer<typeof brandProfileUpdateSchema>;

// Avatars are stored as data URLs directly in creator_profiles.avatar_url
// until real object storage exists (see README) — cap the size so this
// stopgap can't be used to stuff arbitrarily large blobs into Postgres.
export const MAX_AVATAR_DATA_URL_LENGTH = 300_000;

export const avatarUpdateSchema = z.object({
  avatarUrl: z.string().trim().startsWith("data:image/").max(MAX_AVATAR_DATA_URL_LENGTH),
});
