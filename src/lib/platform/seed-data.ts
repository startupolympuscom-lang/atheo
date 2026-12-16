import type {
  AppNotification,
  Brand,
  BrandDeal,
  BrandUser,
  Campaign,
  CampaignAnalytics,
  ContentItem,
  ContentSubmission,
  CreatorProfile,
  DiscoverableCreator,
  Interest,
  Offer,
  ScheduledPost,
} from "./types";
import { computeBidAmount } from "./cpm";

export const SEED_BRANDS: Brand[] = [
  {
    id: "estee-lauder",
    name: "Estée Lauder",
    category: "Beauty",
    description: "Global prestige beauty house looking for long-term skincare ambassadors.",
    budgetRange: "$$$$",
    location: "New York, US",
  },
  {
    id: "dieti-natura",
    name: "Dieti Natura",
    category: "Beauty",
    description: "Natural wellness and skincare, sourced and formulated in-house.",
    budgetRange: "$$",
    location: "Milan, IT",
  },
  {
    id: "lumen-skincare",
    name: "Lumen Skincare",
    category: "Beauty",
    description: "Clean-beauty startup looking for early creator partners to grow with.",
    budgetRange: "$",
    location: "Austin, US",
  },
  {
    id: "hacoo",
    name: "Hacoo",
    category: "Lifestyle",
    description: "Everyday home and lifestyle goods, designed for real routines.",
    budgetRange: "$$",
    location: "Paris, FR",
  },
  {
    id: "marrow-co",
    name: "Marrow & Co.",
    category: "Lifestyle",
    description: "Slow-living home goods for people who like their mornings quiet.",
    budgetRange: "$$",
    location: "Copenhagen, DK",
  },
  {
    id: "verlaine-atelier",
    name: "Verlaine Atelier",
    category: "Fashion",
    description: "Contemporary ready-to-wear with a small, seasonal drop calendar.",
    budgetRange: "$$$",
    location: "Paris, FR",
  },
  {
    id: "solstice-denim",
    name: "Solstice Denim",
    category: "Fashion",
    description: "Sustainably produced denim, looking for creators who live in it.",
    budgetRange: "$$",
    location: "Los Angeles, US",
  },
  {
    id: "glow-theory",
    name: "Glow Theory",
    category: "UGC",
    description: "DTC skincare brand that runs almost entirely on creator UGC.",
    budgetRange: "$",
    location: "Remote",
  },
  {
    id: "kindred-home",
    name: "Kindred Home",
    category: "UGC",
    description: "DTC home goods looking for authentic unboxing and daily-use content.",
    budgetRange: "$",
    location: "Remote",
  },
];

export const SEED_PROFILE: CreatorProfile = {
  name: "Maya Chen",
  handle: "@mayacreates",
  avatarInitials: "MC",
  avatarUrl: null,
  location: "Los Angeles, US",
  niches: ["Beauty", "Lifestyle"],
  bio: "Beauty and lifestyle creator. I make the kind of content I'd actually stop scrolling for — real routines, honest reviews, no overproduced nonsense.",
  lookingFor:
    "Long-term partnerships with beauty and lifestyle brands I'd use anyway — skincare, clean self-care, slow-living home goods. Open to UGC-only deals too.",
  socialAccounts: [
    { platform: "Instagram", handle: "@mayacreates", followers: 84200, verified: true, medianViews: 18000 },
    { platform: "TikTok", handle: "@mayacreates", followers: 212500, verified: true, medianViews: 95000 },
    { platform: "YouTube", handle: "Maya Chen", followers: 31800, verified: false, medianViews: 9500 },
  ],
};

const now = Date.now();
const day = 86_400_000;

export const SEED_INTERESTS: Interest[] = [
  {
    id: "interest-seed-1",
    brandId: "dieti-natura",
    initiatedBy: "creator",
    status: "accepted",
    message: "Would love to create a routine video featuring your new serum line.",
    createdAt: now - 6 * day,
    respondedAt: now - 5 * day,
  },
];

export const SEED_NOTIFICATIONS: AppNotification[] = [
  {
    id: "notif-seed-1",
    type: "system",
    title: "Welcome to Atheo",
    body: "This is a live demo. Try expressing interest in a brand from the Brands page — replies show up right here.",
    createdAt: now - 7 * day,
    read: true,
  },
  {
    id: "notif-seed-2",
    type: "brand_reply",
    title: "Dieti Natura accepted your interest",
    body: "\"We'd love to have you — let's get a deal brief over to you.\"",
    createdAt: now - 5 * day,
    read: true,
    brandId: "dieti-natura",
  },
  {
    id: "notif-seed-3",
    type: "deal_offer",
    title: "New brand deal: Dieti Natura",
    body: "A deliverables checklist has been added to your Creative Space.",
    createdAt: now - 5 * day,
    read: false,
    brandId: "dieti-natura",
  },
];

export const SEED_DEALS: BrandDeal[] = [
  {
    id: "deal-seed-1",
    brandId: "dieti-natura",
    title: "Serum launch — routine video",
    compensation: "$1,800 + product",
    amount: 1800,
    deliverables: [
      { label: "1 Instagram Reel", done: true },
      { label: "2 Instagram Stories", done: true },
      { label: "1 TikTok video", done: false },
    ],
    deadline: now + 9 * day,
    status: "in_progress",
    rating: {
      stars: 5,
      review: "Loving the Reel and Stories so far — exactly the tone we wanted.",
      stage: "mid",
      ratedAt: now - 2 * day,
    },
    messages: [
      {
        id: "msg-seed-1",
        sender: "brand",
        text: "Excited to see what you put together for the serum launch! Let us know if you need anything.",
        sentAt: now - 5 * day,
      },
      {
        id: "msg-seed-2",
        sender: "creator",
        text: "Thank you! Filming the routine video this week — will share a draft before it goes live.",
        sentAt: now - 4 * day,
      },
    ],
    paymentStatus: "unbilled",
    invoicedAt: null,
    paidAt: null,
  },
];

export const SEED_CONTENT: ContentItem[] = [
  {
    id: "content-seed-1",
    kind: "video",
    title: "Morning routine — new serum",
    previewUrl: null,
    status: "ready",
    createdAt: now - 4 * day,
    captionSuggestions: [],
    availableForSponsorship: true,
    askingCpm: 30,
  },
  {
    id: "content-seed-2",
    kind: "video",
    title: "Get ready with me — weekend edit",
    previewUrl: null,
    status: "editing",
    createdAt: now - 1 * day,
    captionSuggestions: [],
    availableForSponsorship: false,
    askingCpm: null,
  },
];

export const SEED_SCHEDULED_POSTS: ScheduledPost[] = [
  {
    id: "scheduled-seed-1",
    platform: "Instagram",
    caption: "New serum, same honest review you came here for 🤍",
    scheduledAt: now + 2 * day,
    reminder: true,
    status: "scheduled",
    contentId: "content-seed-1",
  },
];

// --- Brand persona demo (CPM-bidding model) ---

/** The discoverable-creator id that mirrors the demo's own creator persona (Maya Chen / `SEED_PROFILE`). */
export const OWN_CREATOR_ID = "creator-maya";

export const SEED_BRAND_USER: BrandUser = {
  id: "brand-user",
  name: "Aurelle Beauty",
  avatarInitials: "AB",
  category: "Beauty",
  description: "DTC skincare and self-care brand running always-on creator partnerships.",
};

export const SEED_DISCOVERABLE_CREATORS: DiscoverableCreator[] = [
  {
    id: OWN_CREATOR_ID,
    name: "Maya Chen",
    handle: "@mayacreates",
    avatarInitials: "MC",
    location: "Los Angeles, US",
    niches: ["Beauty", "Lifestyle"],
    socialAccounts: [
      { platform: "Instagram", handle: "@mayacreates", followers: 84200, verified: true, medianViews: 18000 },
      { platform: "TikTok", handle: "@mayacreates", followers: 212500, verified: true, medianViews: 95000 },
      { platform: "YouTube", handle: "Maya Chen", followers: 31800, verified: false, medianViews: 9500 },
    ],
  },
  {
    id: "creator-jordan",
    name: "Jordan Blake",
    handle: "@jordanblakestyle",
    avatarInitials: "JB",
    location: "New York, US",
    niches: ["Fashion"],
    socialAccounts: [
      { platform: "Instagram", handle: "@jordanblakestyle", followers: 156000, verified: true, medianViews: 42000 },
      { platform: "TikTok", handle: "@jordanblakestyle", followers: 98000, verified: false, medianViews: 61000 },
    ],
  },
  {
    id: "creator-priya",
    name: "Priya Nair",
    handle: "@priyamakes",
    avatarInitials: "PN",
    location: "Austin, US",
    niches: ["UGC", "Lifestyle"],
    socialAccounts: [
      { platform: "TikTok", handle: "@priyamakes", followers: 64500, verified: false, medianViews: 38000 },
      { platform: "Instagram", handle: "@priyamakes", followers: 29800, verified: false, medianViews: 7200 },
    ],
  },
  {
    id: "creator-theo",
    name: "Theo Martins",
    handle: "@theowears",
    avatarInitials: "TM",
    location: "Copenhagen, DK",
    niches: ["Fashion", "UGC"],
    socialAccounts: [
      { platform: "Instagram", handle: "@theowears", followers: 47300, verified: false, medianViews: 11000 },
      { platform: "YouTube", handle: "Theo Martins", followers: 18200, verified: false, medianViews: 6100 },
    ],
  },
];

export const SEED_CAMPAIGNS: Campaign[] = [
  {
    id: "campaign-seed-1",
    brandId: SEED_BRAND_USER.id,
    name: "Spring Glow Launch",
    brief: "Launching our reformulated vitamin C serum — looking for honest, routine-style integrations.",
    targetNiches: ["Beauty", "Lifestyle"],
    targetPlatforms: ["Instagram", "TikTok"],
    targetCpm: 35,
    budget: 8000,
    spent: 0,
    deliverableRequirements: "1 dedicated video (60s+) + 2 supporting stories, organic placement.",
    status: "active",
    createdAt: now - 3 * day,
  },
];

const mayaTiktok = SEED_DISCOVERABLE_CREATORS[0].socialAccounts.find((a) => a.platform === "TikTok")!;

export const SEED_OFFERS: Offer[] = [
  {
    id: "offer-seed-1",
    campaignId: "campaign-seed-1",
    brandId: SEED_BRAND_USER.id,
    creatorId: OWN_CREATOR_ID,
    platform: "TikTok",
    medianViewsSnapshot: mayaTiktok.medianViews,
    cpm: 35,
    bidAmount: computeBidAmount(35, mayaTiktok.medianViews),
    matchScore: 91,
    timelineDays: 7,
    deliverableRequirements: "1 dedicated video (60s+) + 2 supporting stories, organic placement.",
    status: "pending",
    createdAt: now - 1 * day,
    respondedAt: null,
    dealId: null,
  },
];

export const SEED_SUBMISSIONS: ContentSubmission[] = [];

export const SEED_ANALYTICS: CampaignAnalytics[] = [];
