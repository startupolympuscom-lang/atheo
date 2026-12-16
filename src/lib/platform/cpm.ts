import type { BrandCategory, DiscoverableCreator, SocialAccount, SocialPlatform } from "./types";

/** Standardized CPM pricing: bid = CPM x (median views / 1000) — no per-deal negotiation. */
export function computeBidAmount(cpm: number, medianViews: number): number {
  return Math.round(cpm * (medianViews / 1000));
}

export function findAccountFor(
  creator: { socialAccounts: SocialAccount[] },
  platform: SocialPlatform,
): SocialAccount | undefined {
  return creator.socialAccounts.find((a) => a.platform === platform);
}

/**
 * Predicted-performance score shown to a brand before it commits spend —
 * niche overlap plus a stable per-creator jitter (hashed from the creator
 * id), same deterministic-but-not-suspiciously-round approach as the
 * existing brand match-score.ts.
 */
export function computePredictedMatch(creator: DiscoverableCreator, targetNiches: BrandCategory[]): number {
  const overlap = creator.niches.some((n) => targetNiches.includes(n));
  const base = overlap ? 84 : 56;

  let hash = 11;
  for (const char of creator.id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const jitter = (hash % 15) - 5;

  return Math.max(35, Math.min(99, base + jitter));
}
