export type SocialPlatform = "Instagram" | "TikTok" | "YouTube" | "X";

export interface SocialAccount {
  platform: SocialPlatform;
  handle: string;
  followers: number;
  verified: boolean;
  /** Historical median views per post — the input to CPM-based bid math. */
  medianViews: number;
}

export interface CreatorProfile {
  name: string;
  handle: string;
  avatarInitials: string;
  avatarUrl: string | null;
  location: string;
  niches: string[];
  bio: string;
  lookingFor: string;
  socialAccounts: SocialAccount[];
}

export type BrandCategory = "Beauty" | "Fashion" | "Lifestyle" | "UGC";

export interface Brand {
  id: string;
  name: string;
  category: BrandCategory;
  description: string;
  budgetRange: string;
  location: string;
}

export type InterestStatus = "pending" | "accepted" | "declined";

export interface Interest {
  id: string;
  brandId: string;
  initiatedBy: "creator" | "brand";
  status: InterestStatus;
  message: string;
  createdAt: number;
  respondedAt: number | null;
}

export type NotificationType =
  | "brand_interest"
  | "brand_reply"
  | "deal_offer"
  | "rating"
  | "reminder"
  | "deal_message"
  | "payment"
  | "offer_received"
  | "offer_update"
  | "system";

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  brandId?: string;
}

export type ContentStatus = "uploaded" | "editing" | "ready";
export type ContentKind = "video" | "image";

export interface ContentItem {
  id: string;
  kind: ContentKind;
  title: string;
  previewUrl: string | null;
  status: ContentStatus;
  createdAt: number;
  captionSuggestions: string[];
  /** Creator-listed ad inventory — "sell ad spots" in an upcoming upload, independent of any specific offer. */
  availableForSponsorship: boolean;
  askingCpm: number | null;
}

export type ScheduledPostStatus = "scheduled" | "posted";

export interface ScheduledPost {
  id: string;
  platform: SocialPlatform;
  caption: string;
  scheduledAt: number;
  reminder: boolean;
  status: ScheduledPostStatus;
  contentId?: string;
}

export type DealStatus = "offered" | "in_progress" | "completed";

export interface DealRating {
  stars: 1 | 2 | 3 | 4 | 5;
  review: string;
  stage: "mid" | "final";
  ratedAt: number;
}

export type PaymentStatus = "unbilled" | "invoiced" | "paid";

export interface DealMessage {
  id: string;
  sender: "creator" | "brand";
  text: string;
  sentAt: number;
}

export interface BrandDeal {
  id: string;
  brandId: string;
  title: string;
  compensation: string;
  amount: number;
  deliverables: { label: string; done: boolean }[];
  deadline: number;
  status: DealStatus;
  rating: DealRating | null;
  messages: DealMessage[];
  paymentStatus: PaymentStatus;
  invoicedAt: number | null;
  paidAt: number | null;
}

/**
 * CPM-bidding model (benchmarked against Agentio's programmatic ad-exchange
 * approach): a brand runs a Campaign, discovers creators, and sends a
 * pre-priced Offer — CPM x the creator's own historical median views —
 * rather than negotiating a flat fee. The creator just accepts or skips.
 * An accepted Offer creates a BrandDeal, reusing the existing
 * deliverables/messaging/rating/payment machinery unchanged.
 */

export interface BrandUser {
  id: string;
  name: string;
  avatarInitials: string;
  category: BrandCategory;
  description: string;
}

/** Other creators a brand can discover and send offers to — read-only seed profiles, not full personas. */
export interface DiscoverableCreator {
  id: string;
  name: string;
  handle: string;
  avatarInitials: string;
  location: string;
  niches: BrandCategory[];
  socialAccounts: SocialAccount[];
}

export type CampaignStatus = "draft" | "active" | "paused" | "completed";

export interface Campaign {
  id: string;
  brandId: string;
  name: string;
  brief: string;
  targetNiches: BrandCategory[];
  targetPlatforms: SocialPlatform[];
  targetCpm: number;
  budget: number;
  spent: number;
  deliverableRequirements: string;
  status: CampaignStatus;
  createdAt: number;
}

export type OfferStatus = "pending" | "accepted" | "skipped";

export interface Offer {
  id: string;
  campaignId: string;
  brandId: string;
  creatorId: string;
  platform: SocialPlatform;
  /** Locked in at send time, so later follower/median-view changes don't retroactively alter an existing offer. */
  medianViewsSnapshot: number;
  cpm: number;
  bidAmount: number;
  matchScore: number;
  timelineDays: number;
  deliverableRequirements: string;
  status: OfferStatus;
  createdAt: number;
  respondedAt: number | null;
  dealId: string | null;
}

export type SubmissionStatus = "submitted" | "changes_requested" | "approved" | "live";

export interface ContentSubmission {
  id: string;
  offerId: string;
  contentId: string;
  status: SubmissionStatus;
  brandFeedback: string | null;
  submittedAt: number;
  reviewedAt: number | null;
}

export interface CampaignAnalytics {
  offerId: string;
  views: number;
  clicks: number;
  conversions: number;
  roas: number;
  updatedAt: number;
}

export interface PlatformState {
  profile: CreatorProfile;
  brands: Brand[];
  interests: Interest[];
  notifications: AppNotification[];
  content: ContentItem[];
  scheduledPosts: ScheduledPost[];
  deals: BrandDeal[];
  brandUser: BrandUser;
  discoverableCreators: DiscoverableCreator[];
  campaigns: Campaign[];
  offers: Offer[];
  submissions: ContentSubmission[];
  analytics: CampaignAnalytics[];
}
