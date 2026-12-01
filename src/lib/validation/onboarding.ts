import { z } from "zod";

export const SOCIAL_PLATFORMS = ["instagram", "tiktok", "youtube", "facebook", "linkedin", "x"] as const;

export const NICHE_OPTIONS = [
  "Beauty",
  "Fashion",
  "Lifestyle",
  "UGC",
  "Fitness",
  "Food",
  "Travel",
  "Tech",
  "Gaming",
  "Finance",
] as const;

export const brandOnboardingSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required").max(200),
  website: z.string().trim().max(300).optional().or(z.literal("")),
  industry: z.string().trim().max(120).optional().or(z.literal("")),
  country: z.string().trim().min(2, "Country is required").max(120),
  description: z.string().trim().max(2000).optional().or(z.literal("")),
});

export type BrandOnboardingInput = z.infer<typeof brandOnboardingSchema>;

export const creatorOnboardingSchema = z.object({
  displayName: z.string().trim().min(2, "Display name is required").max(120),
  bio: z.string().trim().max(2000).optional().or(z.literal("")),
  country: z.string().trim().min(2, "Country is required").max(120),
  city: z.string().trim().max(120).optional().or(z.literal("")),
  niches: z.array(z.enum(NICHE_OPTIONS)).min(1, "Pick at least one niche").max(6),
  socialPlatform: z.enum(SOCIAL_PLATFORMS),
  socialHandle: z.string().trim().min(1, "Handle is required").max(120),
  socialFollowers: z.number().int().min(0).max(1_000_000_000),
});

export type CreatorOnboardingInput = z.infer<typeof creatorOnboardingSchema>;
