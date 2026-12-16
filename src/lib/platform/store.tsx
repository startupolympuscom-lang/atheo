"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import type {
  AppNotification,
  BrandDeal,
  Campaign,
  CampaignAnalytics,
  ContentItem,
  ContentStatus,
  ContentSubmission,
  CreatorProfile,
  DealMessage,
  Interest,
  InterestStatus,
  Offer,
  PlatformState,
  ScheduledPost,
  SocialAccount,
  SocialPlatform,
} from "./types";
import {
  OWN_CREATOR_ID,
  SEED_ANALYTICS,
  SEED_BRANDS,
  SEED_BRAND_USER,
  SEED_CAMPAIGNS,
  SEED_CONTENT,
  SEED_DEALS,
  SEED_DISCOVERABLE_CREATORS,
  SEED_INTERESTS,
  SEED_NOTIFICATIONS,
  SEED_OFFERS,
  SEED_PROFILE,
  SEED_SCHEDULED_POSTS,
  SEED_SUBMISSIONS,
} from "./seed-data";
import { generateRating } from "./rating-generator";
import { generateBrandReply } from "./message-generator";
import { computeBidAmount, computePredictedMatch, findAccountFor } from "./cpm";

const STORAGE_KEY = "atheo-platform-demo-v1";

function initialState(): PlatformState {
  return {
    profile: SEED_PROFILE,
    brands: SEED_BRANDS,
    interests: SEED_INTERESTS,
    notifications: SEED_NOTIFICATIONS,
    content: SEED_CONTENT,
    scheduledPosts: SEED_SCHEDULED_POSTS,
    deals: SEED_DEALS,
    brandUser: SEED_BRAND_USER,
    discoverableCreators: SEED_DISCOVERABLE_CREATORS,
    campaigns: SEED_CAMPAIGNS,
    offers: SEED_OFFERS,
    submissions: SEED_SUBMISSIONS,
    analytics: SEED_ANALYTICS,
  };
}

/**
 * Backfills fields added to the state shape after earlier builds. Saved
 * localStorage from an older version of the demo won't have e.g.
 * `deal.messages` or the CPM-bidding fields — without this, reading them
 * crashes (`.length` on undefined) or silently hides newer UI.
 */
function normalizeState(raw: unknown): PlatformState {
  const fallback = initialState();
  if (!raw || typeof raw !== "object") return fallback;
  const partial = raw as Partial<PlatformState>;

  const profile: CreatorProfile = {
    ...fallback.profile,
    ...partial.profile,
    avatarUrl: partial.profile?.avatarUrl ?? null,
    socialAccounts: (partial.profile?.socialAccounts ?? fallback.profile.socialAccounts).map((a) => ({
      ...a,
      medianViews: a.medianViews ?? Math.round(a.followers * 0.2),
    })),
  };

  const deals: BrandDeal[] = (partial.deals ?? fallback.deals).map((d) => ({
    ...d,
    amount: d.amount ?? 0,
    messages: d.messages ?? [],
    paymentStatus: d.paymentStatus ?? "unbilled",
    invoicedAt: d.invoicedAt ?? null,
    paidAt: d.paidAt ?? null,
    rating: d.rating ?? null,
  }));

  const content: ContentItem[] = (partial.content ?? fallback.content).map((c) => ({
    ...c,
    availableForSponsorship: c.availableForSponsorship ?? false,
    askingCpm: c.askingCpm ?? null,
  }));

  return {
    profile,
    brands: partial.brands ?? fallback.brands,
    interests: partial.interests ?? fallback.interests,
    notifications: partial.notifications ?? fallback.notifications,
    content,
    scheduledPosts: partial.scheduledPosts ?? fallback.scheduledPosts,
    deals,
    brandUser: partial.brandUser ?? fallback.brandUser,
    discoverableCreators: partial.discoverableCreators ?? fallback.discoverableCreators,
    campaigns: partial.campaigns ?? fallback.campaigns,
    offers: partial.offers ?? fallback.offers,
    submissions: partial.submissions ?? fallback.submissions,
    analytics: partial.analytics ?? fallback.analytics,
  };
}

type Action =
  | { type: "HYDRATE"; state: unknown }
  | { type: "UPDATE_PROFILE"; patch: Partial<CreatorProfile> }
  | { type: "ADD_SOCIAL_ACCOUNT"; account: SocialAccount }
  | { type: "TICK_FOLLOWERS" }
  | { type: "EXPRESS_INTEREST"; id: string; brandId: string; message: string }
  | { type: "RECEIVE_BRAND_INTEREST"; id: string; brandId: string }
  | { type: "RESOLVE_INTEREST"; interestId: string; status: "accepted" | "declined" }
  | { type: "MARK_NOTIFICATION_READ"; id: string }
  | { type: "MARK_ALL_NOTIFICATIONS_READ" }
  | { type: "ADD_CONTENT"; item: ContentItem }
  | { type: "UPDATE_CONTENT_STATUS"; id: string; status: ContentStatus }
  | { type: "SET_CAPTION_SUGGESTIONS"; id: string; suggestions: string[] }
  | { type: "SCHEDULE_POST"; post: ScheduledPost }
  | { type: "DELETE_SCHEDULED_POST"; id: string }
  | { type: "REMINDER_FIRED"; postId: string }
  | { type: "ADD_NOTIFICATION"; notification: AppNotification }
  | { type: "TOGGLE_DELIVERABLE"; dealId: string; index: number }
  | { type: "RECEIVE_RATING"; dealId: string; stage: "mid" | "final" }
  | { type: "SEND_DEAL_MESSAGE"; dealId: string; message: DealMessage }
  | { type: "MARK_DEAL_INVOICED"; dealId: string }
  | { type: "MARK_DEAL_PAID"; dealId: string }
  | { type: "CREATE_CAMPAIGN"; campaign: Campaign }
  | { type: "SEND_OFFER"; offer: Offer }
  | { type: "RESPOND_TO_OFFER"; offerId: string; status: "accepted" | "skipped" }
  | { type: "SUBMIT_OFFER_CONTENT"; offerId: string; contentId: string; submissionId: string }
  | { type: "REVIEW_SUBMISSION"; submissionId: string; status: "approved" | "changes_requested"; feedback: string | null }
  | { type: "SUBMISSION_LIVE"; submissionId: string; analytics: CampaignAnalytics }
  | { type: "TOGGLE_CONTENT_SPONSORSHIP"; contentId: string; availableForSponsorship: boolean; askingCpm: number | null };

function deriveDealStatus(deliverables: { done: boolean }[]): BrandDeal["status"] {
  if (deliverables.every((d) => d.done)) return "completed";
  if (deliverables.some((d) => d.done)) return "in_progress";
  return "offered";
}

function reducer(state: PlatformState, action: Action): PlatformState {
  switch (action.type) {
    case "HYDRATE":
      return normalizeState(action.state);

    case "UPDATE_PROFILE":
      return { ...state, profile: { ...state.profile, ...action.patch } };

    case "ADD_SOCIAL_ACCOUNT":
      return {
        ...state,
        profile: {
          ...state.profile,
          socialAccounts: [...state.profile.socialAccounts, action.account],
        },
      };

    case "TICK_FOLLOWERS":
      return {
        ...state,
        profile: {
          ...state.profile,
          socialAccounts: state.profile.socialAccounts.map((acc) => {
            // Mostly-upward organic drift, with an occasional small dip.
            const direction = Math.random() < 0.88 ? 1 : -1;
            const magnitude = Math.max(1, Math.round(acc.followers * 0.00015 * Math.random()));
            return { ...acc, followers: Math.max(0, acc.followers + direction * magnitude) };
          }),
        },
      };

    case "EXPRESS_INTEREST": {
      const interest: Interest = {
        id: action.id,
        brandId: action.brandId,
        initiatedBy: "creator",
        status: "pending",
        message: action.message,
        createdAt: Date.now(),
        respondedAt: null,
      };
      return { ...state, interests: [interest, ...state.interests] };
    }

    case "RECEIVE_BRAND_INTEREST": {
      const brand = state.brands.find((b) => b.id === action.brandId);
      if (!brand) return state;
      const interest: Interest = {
        id: action.id,
        brandId: action.brandId,
        initiatedBy: "brand",
        status: "pending",
        message: `${brand.name} would like to collaborate with you.`,
        createdAt: Date.now(),
        respondedAt: null,
      };
      const notification: AppNotification = {
        id: `notif-${action.id}`,
        type: "brand_interest",
        title: `${brand.name} is interested in working with you`,
        body: "Respond from the Brands page to start the conversation.",
        createdAt: Date.now(),
        read: false,
        brandId: action.brandId,
      };
      return {
        ...state,
        interests: [interest, ...state.interests],
        notifications: [notification, ...state.notifications],
      };
    }

    case "RESOLVE_INTEREST": {
      const interest = state.interests.find((i) => i.id === action.interestId);
      if (!interest || interest.status !== "pending") return state;
      const brand = state.brands.find((b) => b.id === interest.brandId);

      const updatedInterests = state.interests.map((i) =>
        i.id === action.interestId ? { ...i, status: action.status, respondedAt: Date.now() } : i,
      );

      const isBrandReplyingToCreator = interest.initiatedBy === "creator";
      const notification: AppNotification = {
        id: `notif-resolve-${action.interestId}`,
        type: isBrandReplyingToCreator ? "brand_reply" : "system",
        title: isBrandReplyingToCreator
          ? `${brand?.name ?? "A brand"} ${action.status} your interest`
          : `You ${action.status} ${brand?.name ?? "a brand"}'s interest`,
        body:
          action.status === "accepted"
            ? "A deal has been added to your Creative Space."
            : "No deal this time — keep browsing, more brands are open to pitches.",
        createdAt: Date.now(),
        read: false,
        brandId: interest.brandId,
      };

      let deals = state.deals;
      if (action.status === "accepted" && brand) {
        const compensation =
          brand.budgetRange === "$$$$"
            ? "$3,500 + product"
            : brand.budgetRange === "$$$"
              ? "$2,200 + product"
              : brand.budgetRange === "$$"
                ? "$1,200 + product"
                : "Product + affiliate commission";
        const amount =
          brand.budgetRange === "$$$$" ? 3500 : brand.budgetRange === "$$$" ? 2200 : brand.budgetRange === "$$" ? 1200 : 0;
        const deal: BrandDeal = {
          id: `deal-${action.interestId}`,
          brandId: brand.id,
          title: `${brand.name} collaboration`,
          compensation,
          amount,
          deliverables: [
            { label: "1 Instagram Reel", done: false },
            { label: "2 Instagram Stories", done: false },
            { label: "1 TikTok video", done: false },
          ],
          deadline: Date.now() + 14 * 86_400_000,
          status: "offered",
          rating: null,
          messages: [],
          paymentStatus: "unbilled",
          invoicedAt: null,
          paidAt: null,
        };
        deals = [deal, ...state.deals];
      }

      return {
        ...state,
        interests: updatedInterests,
        notifications: [notification, ...state.notifications],
        deals,
      };
    }

    case "MARK_NOTIFICATION_READ":
      return {
        ...state,
        notifications: state.notifications.map((n) => (n.id === action.id ? { ...n, read: true } : n)),
      };

    case "MARK_ALL_NOTIFICATIONS_READ":
      return { ...state, notifications: state.notifications.map((n) => ({ ...n, read: true })) };

    case "ADD_CONTENT":
      return { ...state, content: [action.item, ...state.content] };

    case "UPDATE_CONTENT_STATUS":
      return {
        ...state,
        content: state.content.map((c) => (c.id === action.id ? { ...c, status: action.status } : c)),
      };

    case "SET_CAPTION_SUGGESTIONS":
      return {
        ...state,
        content: state.content.map((c) =>
          c.id === action.id ? { ...c, captionSuggestions: action.suggestions } : c,
        ),
      };

    case "SCHEDULE_POST":
      return { ...state, scheduledPosts: [action.post, ...state.scheduledPosts] };

    case "DELETE_SCHEDULED_POST":
      return { ...state, scheduledPosts: state.scheduledPosts.filter((p) => p.id !== action.id) };

    case "REMINDER_FIRED":
      return {
        ...state,
        scheduledPosts: state.scheduledPosts.map((p) => (p.id === action.postId ? { ...p, reminder: false } : p)),
      };

    case "ADD_NOTIFICATION":
      return { ...state, notifications: [action.notification, ...state.notifications] };

    case "TOGGLE_DELIVERABLE":
      return {
        ...state,
        deals: state.deals.map((d) => {
          if (d.id !== action.dealId) return d;
          const deliverables = d.deliverables.map((item, i) =>
            i === action.index ? { ...item, done: !item.done } : item,
          );
          return { ...d, deliverables, status: deriveDealStatus(deliverables) };
        }),
      };

    case "RECEIVE_RATING": {
      const deal = state.deals.find((d) => d.id === action.dealId);
      if (!deal) return state;
      const brand = state.brands.find((b) => b.id === deal.brandId);
      const { stars, review } = generateRating(action.stage);

      const notification: AppNotification = {
        id: `notif-rating-${action.dealId}-${action.stage}`,
        type: "rating",
        title: `${brand?.name ?? "A brand"} rated you ${stars}★`,
        body: review,
        createdAt: Date.now(),
        read: false,
        brandId: deal.brandId,
      };

      return {
        ...state,
        deals: state.deals.map((d) =>
          d.id === action.dealId ? { ...d, rating: { stars, review, stage: action.stage, ratedAt: Date.now() } } : d,
        ),
        notifications: [notification, ...state.notifications],
      };
    }

    case "SEND_DEAL_MESSAGE": {
      const deal = state.deals.find((d) => d.id === action.dealId);
      if (!deal) return state;
      const deals = state.deals.map((d) =>
        d.id === action.dealId ? { ...d, messages: [...d.messages, action.message] } : d,
      );
      if (action.message.sender === "brand") {
        const brand = state.brands.find((b) => b.id === deal.brandId);
        const notification: AppNotification = {
          id: `notif-msg-${action.message.id}`,
          type: "deal_message",
          title: `${brand?.name ?? "A brand"} sent you a message`,
          body: action.message.text,
          createdAt: Date.now(),
          read: false,
          brandId: deal.brandId,
        };
        return { ...state, deals, notifications: [notification, ...state.notifications] };
      }
      return { ...state, deals };
    }

    case "MARK_DEAL_INVOICED":
      return {
        ...state,
        deals: state.deals.map((d) =>
          d.id === action.dealId ? { ...d, paymentStatus: "invoiced", invoicedAt: Date.now() } : d,
        ),
      };

    case "MARK_DEAL_PAID": {
      const deal = state.deals.find((d) => d.id === action.dealId);
      if (!deal) return state;
      const brand = state.brands.find((b) => b.id === deal.brandId);
      const notification: AppNotification = {
        id: `notif-paid-${action.dealId}`,
        type: "payment",
        title: `${brand?.name ?? "A brand"} paid your invoice`,
        body: `$${deal.amount.toLocaleString()} marked as paid for "${deal.title}".`,
        createdAt: Date.now(),
        read: false,
        brandId: deal.brandId,
      };
      return {
        ...state,
        deals: state.deals.map((d) => (d.id === action.dealId ? { ...d, paymentStatus: "paid", paidAt: Date.now() } : d)),
        notifications: [notification, ...state.notifications],
      };
    }

    case "CREATE_CAMPAIGN":
      return { ...state, campaigns: [action.campaign, ...state.campaigns] };

    case "SEND_OFFER": {
      const isOwnCreatorPersona = action.offer.creatorId === OWN_CREATOR_ID;
      const notifications = isOwnCreatorPersona
        ? [
            {
              id: `notif-offer-${action.offer.id}`,
              type: "offer_received" as const,
              title: `${state.brandUser.name} sent you an offer`,
              body: `$${action.offer.bidAmount.toLocaleString()} for ${action.offer.platform} — ${action.offer.deliverableRequirements}`,
              createdAt: Date.now(),
              read: false,
            },
            ...state.notifications,
          ]
        : state.notifications;
      return { ...state, offers: [action.offer, ...state.offers], notifications };
    }

    case "RESPOND_TO_OFFER": {
      const offer = state.offers.find((o) => o.id === action.offerId);
      if (!offer || offer.status !== "pending") return state;

      if (action.status === "skipped") {
        return {
          ...state,
          offers: state.offers.map((o) => (o.id === action.offerId ? { ...o, status: "skipped", respondedAt: Date.now() } : o)),
        };
      }

      const campaign = state.campaigns.find((c) => c.id === offer.campaignId);
      const dealId = `deal-offer-${offer.id}`;
      const deal: BrandDeal = {
        id: dealId,
        brandId: offer.brandId,
        title: campaign?.name ?? "Brand campaign",
        compensation: `$${offer.bidAmount.toLocaleString()} CPM-based (${offer.cpm} CPM × ${offer.medianViewsSnapshot.toLocaleString()} median views)`,
        amount: offer.bidAmount,
        deliverables: [{ label: offer.deliverableRequirements, done: false }],
        deadline: Date.now() + offer.timelineDays * 86_400_000,
        status: "offered",
        rating: null,
        messages: [],
        paymentStatus: "unbilled",
        invoicedAt: null,
        paidAt: null,
      };

      return {
        ...state,
        offers: state.offers.map((o) =>
          o.id === action.offerId ? { ...o, status: "accepted", respondedAt: Date.now(), dealId } : o,
        ),
        campaigns: state.campaigns.map((c) => (c.id === offer.campaignId ? { ...c, spent: c.spent + offer.bidAmount } : c)),
        deals: [deal, ...state.deals],
        notifications: [
          {
            id: `notif-offer-accepted-${offer.id}`,
            type: "offer_update",
            title: `You accepted ${state.brandUser.name}'s offer`,
            body: "A deal has been added to your Creative Space.",
            createdAt: Date.now(),
            read: false,
          },
          ...state.notifications,
        ],
      };
    }

    case "SUBMIT_OFFER_CONTENT": {
      const submission: ContentSubmission = {
        id: action.submissionId,
        offerId: action.offerId,
        contentId: action.contentId,
        status: "submitted",
        brandFeedback: null,
        submittedAt: Date.now(),
        reviewedAt: null,
      };
      return { ...state, submissions: [submission, ...state.submissions] };
    }

    case "REVIEW_SUBMISSION": {
      const submission = state.submissions.find((s) => s.id === action.submissionId);
      if (!submission) return state;
      const submissions = state.submissions.map((s) =>
        s.id === action.submissionId
          ? { ...s, status: action.status, brandFeedback: action.feedback, reviewedAt: Date.now() }
          : s,
      );

      return {
        ...state,
        submissions,
        notifications: [
          {
            id: `notif-review-${action.submissionId}-${Date.now()}`,
            type: "offer_update",
            title:
              action.status === "approved"
                ? `${state.brandUser.name} approved your submission`
                : `${state.brandUser.name} requested changes`,
            body:
              action.status === "approved"
                ? "It's going live — analytics will show up here once it does."
                : (action.feedback ?? "Check the deal for details."),
            createdAt: Date.now(),
            read: false,
          },
          ...state.notifications,
        ],
      };
    }

    case "SUBMISSION_LIVE":
      return {
        ...state,
        submissions: state.submissions.map((s) => (s.id === action.submissionId ? { ...s, status: "live" } : s)),
        analytics: [action.analytics, ...state.analytics],
      };

    case "TOGGLE_CONTENT_SPONSORSHIP":
      return {
        ...state,
        content: state.content.map((c) =>
          c.id === action.contentId
            ? { ...c, availableForSponsorship: action.availableForSponsorship, askingCpm: action.askingCpm }
            : c,
        ),
      };

    default:
      return state;
  }
}

interface PlatformContextValue {
  state: PlatformState;
  updateProfile: (patch: Partial<CreatorProfile>) => void;
  addSocialAccount: (account: SocialAccount) => void;
  expressInterest: (brandId: string, message: string) => void;
  resolveInterest: (interestId: string, status: "accepted" | "declined") => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  addContent: (item: Omit<ContentItem, "id" | "createdAt" | "status" | "captionSuggestions">) => string;
  updateContentStatus: (id: string, status: ContentItem["status"]) => void;
  setCaptionSuggestions: (id: string, suggestions: string[]) => void;
  schedulePost: (post: Omit<ScheduledPost, "id" | "status">) => void;
  deleteScheduledPost: (id: string) => void;
  toggleDeliverable: (dealId: string, index: number) => void;
  sendDealMessage: (dealId: string, text: string) => void;
  markDealInvoiced: (dealId: string) => void;
  notify: (notification: Omit<AppNotification, "id" | "createdAt" | "read">) => void;
  createCampaign: (input: {
    name: string;
    brief: string;
    targetNiches: Campaign["targetNiches"];
    targetPlatforms: SocialPlatform[];
    targetCpm: number;
    budget: number;
    deliverableRequirements: string;
  }) => void;
  sendOffer: (input: {
    campaignId: string;
    creatorId: string;
    platform: SocialPlatform;
    cpm: number;
    timelineDays: number;
    deliverableRequirements: string;
  }) => void;
  respondToOffer: (offerId: string, status: "accepted" | "skipped") => void;
  submitOfferContent: (offerId: string, contentId: string) => void;
  reviewSubmission: (submissionId: string, status: "approved" | "changes_requested", feedback: string | null) => void;
  toggleContentSponsorship: (contentId: string, availableForSponsorship: boolean, askingCpm: number | null) => void;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const hydrated = useRef(false);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Hydrate from localStorage once, client-side only.
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "HYDRATE", state: JSON.parse(raw) });
    } catch {
      // ignore corrupt/missing storage, keep seed state
    } finally {
      hydrated.current = true;
    }
  }, []);

  // Persist on every change, after the initial hydration pass.
  useEffect(() => {
    if (!hydrated.current) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full/unavailable — demo still works for this session
    }
  }, [state]);

  // Live follower counters.
  useEffect(() => {
    const id = setInterval(() => dispatch({ type: "TICK_FOLLOWERS" }), 4000);
    return () => clearInterval(id);
  }, []);

  // Occasionally, a brand reaches out first — picked from brands with no
  // existing interest record yet, read fresh off stateRef to avoid a stale
  // closure without re-creating this timer on every state change.
  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>;
    const scheduleNext = () => {
      const delay = 45_000 + Math.random() * 45_000;
      timeout = setTimeout(() => {
        const { brands, interests } = stateRef.current;
        const contactedBrandIds = new Set(interests.map((i) => i.brandId));
        const candidates = brands.filter((b) => !contactedBrandIds.has(b.id));
        if (candidates.length > 0) {
          const brand = candidates[Math.floor(Math.random() * candidates.length)];
          dispatch({ type: "RECEIVE_BRAND_INTEREST", id: `interest-${Date.now()}`, brandId: brand.id });
        }
        scheduleNext();
      }, delay);
    };
    scheduleNext();
    return () => clearTimeout(timeout);
  }, []);

  // Fire due reminders for scheduled posts.
  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      for (const post of stateRef.current.scheduledPosts) {
        if (post.reminder && post.status === "scheduled" && post.scheduledAt - now <= 60_000) {
          dispatch({
            type: "ADD_NOTIFICATION",
            notification: {
              id: `notif-reminder-${post.id}-${now}`,
              type: "reminder",
              title: "Scheduled post reminder",
              body: `Your ${post.platform} post goes live soon: "${post.caption.slice(0, 60)}${post.caption.length > 60 ? "…" : ""}"`,
              createdAt: now,
              read: false,
            },
          });
          dispatch({ type: "REMINDER_FIRED", postId: post.id });
        }
      }
    }, 15_000);
    return () => clearInterval(id);
  }, []);

  const updateProfile = useCallback((patch: Partial<CreatorProfile>) => dispatch({ type: "UPDATE_PROFILE", patch }), []);
  const addSocialAccount = useCallback((account: SocialAccount) => dispatch({ type: "ADD_SOCIAL_ACCOUNT", account }), []);

  const expressInterest = useCallback((brandId: string, message: string) => {
    const id = `interest-${Date.now()}`;
    dispatch({ type: "EXPRESS_INTEREST", id, brandId, message });
    const delay = 6000 + Math.random() * 6000;
    setTimeout(() => {
      const status: InterestStatus = Math.random() < 0.7 ? "accepted" : "declined";
      dispatch({ type: "RESOLVE_INTEREST", interestId: id, status });
    }, delay);
  }, []);

  const resolveInterest = useCallback((interestId: string, status: "accepted" | "declined") => {
    dispatch({ type: "RESOLVE_INTEREST", interestId, status });
  }, []);

  const markNotificationRead = useCallback((id: string) => dispatch({ type: "MARK_NOTIFICATION_READ", id }), []);
  const markAllNotificationsRead = useCallback(() => dispatch({ type: "MARK_ALL_NOTIFICATIONS_READ" }), []);

  const addContent = useCallback((item: Omit<ContentItem, "id" | "createdAt" | "status" | "captionSuggestions">) => {
    const id = `content-${Date.now()}`;
    dispatch({
      type: "ADD_CONTENT",
      item: { ...item, id, createdAt: Date.now(), status: "uploaded", captionSuggestions: [] },
    });
    return id;
  }, []);

  const setCaptionSuggestions = useCallback(
    (id: string, suggestions: string[]) => dispatch({ type: "SET_CAPTION_SUGGESTIONS", id, suggestions }),
    [],
  );

  const schedulePost = useCallback((post: Omit<ScheduledPost, "id" | "status">) => {
    dispatch({ type: "SCHEDULE_POST", post: { ...post, id: `scheduled-${Date.now()}`, status: "scheduled" } });
  }, []);

  const deleteScheduledPost = useCallback((id: string) => dispatch({ type: "DELETE_SCHEDULED_POST", id }), []);
  const toggleDeliverable = useCallback((dealId: string, index: number) => {
    const deal = stateRef.current.deals.find((d) => d.id === dealId);
    dispatch({ type: "TOGGLE_DELIVERABLE", dealId, index });
    if (!deal) return;

    const anyDoneBefore = deal.deliverables.some((d) => d.done);
    const newDeliverables = deal.deliverables.map((d, i) => (i === index ? { ...d, done: !d.done } : d));
    const anyDoneAfter = newDeliverables.some((d) => d.done);
    const allDoneBefore = deal.deliverables.every((d) => d.done);
    const allDoneAfter = newDeliverables.every((d) => d.done);

    // First deliverable checked off: a mid-deal check-in rating, if the brand hasn't rated yet.
    if (!anyDoneBefore && anyDoneAfter && !deal.rating) {
      const delay = 8000 + Math.random() * 7000;
      setTimeout(() => dispatch({ type: "RECEIVE_RATING", dealId, stage: "mid" }), delay);
    }
    // All deliverables just completed: a final rating follows shortly after.
    if (!allDoneBefore && allDoneAfter) {
      const delay = 6000 + Math.random() * 6000;
      setTimeout(() => dispatch({ type: "RECEIVE_RATING", dealId, stage: "final" }), delay);
    }
  }, []);
  const updateContentStatus = useCallback(
    (id: string, status: ContentItem["status"]) => dispatch({ type: "UPDATE_CONTENT_STATUS", id, status }),
    [],
  );
  const sendDealMessage = useCallback((dealId: string, text: string) => {
    const message: DealMessage = { id: `msg-${Date.now()}`, sender: "creator", text, sentAt: Date.now() };
    dispatch({ type: "SEND_DEAL_MESSAGE", dealId, message });
    const delay = 4000 + Math.random() * 5000;
    setTimeout(() => {
      const deal = stateRef.current.deals.find((d) => d.id === dealId);
      if (!deal) return;
      const reply: DealMessage = { id: `msg-${Date.now()}`, sender: "brand", text: generateBrandReply(), sentAt: Date.now() };
      dispatch({ type: "SEND_DEAL_MESSAGE", dealId, message: reply });
    }, delay);
  }, []);
  const markDealInvoiced = useCallback((dealId: string) => {
    dispatch({ type: "MARK_DEAL_INVOICED", dealId });
    const delay = 8000 + Math.random() * 8000;
    setTimeout(() => dispatch({ type: "MARK_DEAL_PAID", dealId }), delay);
  }, []);
  const notify = useCallback(
    (notification: Omit<AppNotification, "id" | "createdAt" | "read">) =>
      dispatch({
        type: "ADD_NOTIFICATION",
        notification: { ...notification, id: `notif-${Date.now()}`, createdAt: Date.now(), read: false },
      }),
    [],
  );

  const createCampaign = useCallback((input: Parameters<PlatformContextValue["createCampaign"]>[0]) => {
    const campaign: Campaign = {
      id: `campaign-${Date.now()}`,
      brandId: stateRef.current.brandUser.id,
      name: input.name,
      brief: input.brief,
      targetNiches: input.targetNiches,
      targetPlatforms: input.targetPlatforms,
      targetCpm: input.targetCpm,
      budget: input.budget,
      spent: 0,
      deliverableRequirements: input.deliverableRequirements,
      status: "active",
      createdAt: Date.now(),
    };
    dispatch({ type: "CREATE_CAMPAIGN", campaign });
  }, []);

  const sendOffer = useCallback((input: Parameters<PlatformContextValue["sendOffer"]>[0]) => {
    const creator = stateRef.current.discoverableCreators.find((c) => c.id === input.creatorId);
    if (!creator) return;
    const account = findAccountFor(creator, input.platform);
    if (!account) return;
    const campaign = stateRef.current.campaigns.find((c) => c.id === input.campaignId);

    const offer: Offer = {
      id: `offer-${Date.now()}`,
      campaignId: input.campaignId,
      brandId: stateRef.current.brandUser.id,
      creatorId: input.creatorId,
      platform: input.platform,
      medianViewsSnapshot: account.medianViews,
      cpm: input.cpm,
      bidAmount: computeBidAmount(input.cpm, account.medianViews),
      matchScore: computePredictedMatch(creator, campaign?.targetNiches ?? []),
      timelineDays: input.timelineDays,
      deliverableRequirements: input.deliverableRequirements,
      status: "pending",
      createdAt: Date.now(),
      respondedAt: null,
      dealId: null,
    };
    dispatch({ type: "SEND_OFFER", offer });
  }, []);

  const respondToOffer = useCallback((offerId: string, status: "accepted" | "skipped") => {
    dispatch({ type: "RESPOND_TO_OFFER", offerId, status });
  }, []);

  const submitOfferContent = useCallback((offerId: string, contentId: string) => {
    const submissionId = `submission-${Date.now()}`;
    dispatch({ type: "SUBMIT_OFFER_CONTENT", offerId, contentId, submissionId });
  }, []);

  const reviewSubmission = useCallback(
    (submissionId: string, status: "approved" | "changes_requested", feedback: string | null) => {
      dispatch({ type: "REVIEW_SUBMISSION", submissionId, status, feedback });
      if (status !== "approved") return;

      // Once the brand approves, the content "goes live" with generated
      // analytics shortly after — same simulated-async pattern as ratings
      // and payments elsewhere in the demo.
      const submission = stateRef.current.submissions.find((s) => s.id === submissionId);
      const offer = submission && stateRef.current.offers.find((o) => o.id === submission.offerId);
      if (!offer) return;
      const liveDelay = 5000 + Math.random() * 5000;
      setTimeout(() => {
        const current = stateRef.current.offers.find((o) => o.id === offer.id);
        if (!current) return;
        const views = Math.round(current.medianViewsSnapshot * (0.85 + Math.random() * 0.4));
        const clicks = Math.round(views * (0.01 + Math.random() * 0.02));
        const conversions = Math.round(clicks * (0.04 + Math.random() * 0.06));
        const roas = Math.round(((conversions * 45) / Math.max(1, current.bidAmount)) * 100) / 100;
        dispatch({
          type: "SUBMISSION_LIVE",
          submissionId,
          analytics: { offerId: offer.id, views, clicks, conversions, roas, updatedAt: Date.now() },
        });
      }, liveDelay);
    },
    [],
  );

  const toggleContentSponsorship = useCallback(
    (contentId: string, availableForSponsorship: boolean, askingCpm: number | null) =>
      dispatch({ type: "TOGGLE_CONTENT_SPONSORSHIP", contentId, availableForSponsorship, askingCpm }),
    [],
  );

  return (
    <PlatformContext.Provider
      value={{
        state,
        updateProfile,
        addSocialAccount,
        expressInterest,
        resolveInterest,
        markNotificationRead,
        markAllNotificationsRead,
        addContent,
        updateContentStatus,
        setCaptionSuggestions,
        schedulePost,
        deleteScheduledPost,
        toggleDeliverable,
        sendDealMessage,
        markDealInvoiced,
        notify,
        createCampaign,
        sendOffer,
        respondToOffer,
        submitOfferContent,
        reviewSubmission,
        toggleContentSponsorship,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error("usePlatform must be used within a PlatformProvider");
  return ctx;
}
