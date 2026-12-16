"use client";

import { useState } from "react";
import { Clock, CheckCircle2, XCircle, Eye, MousePointerClick, ShoppingCart, TrendingUp } from "lucide-react";
import { usePlatform } from "@/lib/platform/store";
import { formatRelativeTime } from "@/lib/platform/format";
import type { ContentSubmission, Offer } from "@/lib/platform/types";

export default function BrandOffersPage() {
  const { state } = usePlatform();

  return (
    <div>
      <p className="eyebrow">Offers &amp; reviews</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
        Track responses and approve content.
      </h1>
      <p className="mt-2 max-w-xl text-sm text-atheo-aubergine-soft">
        Offers are priced once and not negotiated — creators simply accept or skip. Once content comes
        in, approve it here to take it live and start collecting analytics.
      </p>

      {state.offers.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-atheo-line bg-atheo-white px-5 py-8 text-center text-sm text-atheo-aubergine-mute">
          No offers yet — send one from Discover Creators.
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-4">
          {state.offers.map((offer) => (
            <OfferRow key={offer.id} offer={offer} />
          ))}
        </div>
      )}
    </div>
  );
}

function OfferRow({ offer }: { offer: Offer }) {
  const { state, reviewSubmission } = usePlatform();
  const creator = state.discoverableCreators.find((c) => c.id === offer.creatorId);
  const campaign = state.campaigns.find((c) => c.id === offer.campaignId);
  const submission = state.submissions.find((s) => s.offerId === offer.id);
  const analytics = state.analytics.find((a) => a.offerId === offer.id);

  return (
    <div className="rounded-2xl border border-atheo-line bg-atheo-white p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-display text-base font-semibold text-atheo-aubergine">
            {creator?.name ?? "Unknown creator"} · {offer.platform}
          </p>
          <p className="mt-0.5 text-xs text-atheo-aubergine-mute">{campaign?.name ?? "Campaign"}</p>
        </div>
        <StatusPill status={offer.status} />
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-atheo-aubergine-soft">
        <span>${offer.bidAmount.toLocaleString()} ({offer.cpm} CPM)</span>
        <span>{offer.matchScore}% predicted match</span>
        <span>{offer.timelineDays}-day timeline</span>
        <span>Sent {formatRelativeTime(offer.createdAt)}</span>
      </div>
      <p className="mt-2 text-xs text-atheo-aubergine-mute">{offer.deliverableRequirements}</p>

      {offer.status === "accepted" && (
        <div className="mt-4 border-t border-atheo-hairline pt-4">
          {!submission ? (
            <p className="text-xs text-atheo-aubergine-mute">Waiting on the creator to submit content for review.</p>
          ) : (
            <SubmissionPanel submission={submission} onReview={reviewSubmission} analytics={analytics} />
          )}
        </div>
      )}
    </div>
  );
}

function SubmissionPanel({
  submission,
  onReview,
  analytics,
}: {
  submission: ContentSubmission;
  onReview: (submissionId: string, status: "approved" | "changes_requested", feedback: string | null) => void;
  analytics?: { views: number; clicks: number; conversions: number; roas: number };
}) {
  const [feedback, setFeedback] = useState("Can you re-shoot the opening with the product label visible?");

  if (submission.status === "submitted") {
    return (
      <div className="rounded-xl bg-atheo-blush/40 p-3">
        <p className="text-xs font-semibold text-atheo-aubergine">Content submitted — awaiting your review.</p>
        <textarea
          rows={2}
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder="Feedback if you request changes…"
          className="mt-2 w-full rounded-lg border border-atheo-line bg-atheo-white px-2.5 py-1.5 text-xs focus:border-atheo-coral focus:outline-none"
        />
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            onClick={() => onReview(submission.id, "approved", null)}
            className="btn-primary !px-3 !py-1.5 text-xs"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => onReview(submission.id, "changes_requested", feedback)}
            className="btn-secondary !px-3 !py-1.5 text-xs"
          >
            Request changes
          </button>
        </div>
      </div>
    );
  }

  if (submission.status === "changes_requested") {
    return (
      <p className="flex items-center gap-1.5 text-xs font-medium text-atheo-aubergine-mute">
        <XCircle className="h-3.5 w-3.5" />
        Changes requested — waiting on a re-submission.
      </p>
    );
  }

  if (submission.status === "approved" || !analytics) {
    return (
      <p className="flex items-center gap-1.5 text-xs font-medium text-atheo-coral">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Approved — going live shortly.
      </p>
    );
  }

  return (
    <div>
      <p className="flex items-center gap-1.5 text-xs font-semibold text-atheo-coral">
        <TrendingUp className="h-3.5 w-3.5" />
        Live — campaign analytics
      </p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <AnalyticsStat icon={Eye} label="Views" value={analytics.views.toLocaleString()} />
        <AnalyticsStat icon={MousePointerClick} label="Clicks" value={analytics.clicks.toLocaleString()} />
        <AnalyticsStat icon={ShoppingCart} label="Conversions" value={analytics.conversions.toLocaleString()} />
        <AnalyticsStat icon={TrendingUp} label="ROAS" value={`${analytics.roas}x`} />
      </div>
    </div>
  );
}

function AnalyticsStat({ icon: Icon, label, value }: { icon: typeof Eye; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-atheo-blush/40 px-3 py-2">
      <p className="flex items-center gap-1 text-[11px] font-medium text-atheo-aubergine-mute">
        <Icon className="h-3 w-3" />
        {label}
      </p>
      <p className="mt-0.5 font-display text-sm font-bold text-atheo-aubergine">{value}</p>
    </div>
  );
}

function StatusPill({ status }: { status: "pending" | "accepted" | "skipped" }) {
  if (status === "pending")
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-atheo-line px-2.5 py-0.5 text-xs text-atheo-aubergine-mute">
        <Clock className="h-3 w-3" /> Pending
      </span>
    );
  if (status === "accepted")
    return (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-atheo-blush px-2.5 py-0.5 text-xs text-atheo-coral">
        <CheckCircle2 className="h-3 w-3" /> Accepted
      </span>
    );
  return (
    <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-atheo-line px-2.5 py-0.5 text-xs text-atheo-aubergine-mute">
      <XCircle className="h-3 w-3" /> Skipped
    </span>
  );
}
