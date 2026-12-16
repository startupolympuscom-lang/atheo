"use client";

import { useState } from "react";
import { Check, X, Clock, CheckCircle2, XCircle, Eye, MousePointerClick, ShoppingCart, TrendingUp, Upload } from "lucide-react";
import { usePlatform } from "@/lib/platform/store";
import { formatRelativeTime, formatFollowers } from "@/lib/platform/format";
import { OWN_CREATOR_ID } from "@/lib/platform/seed-data";
import type { ContentSubmission, Offer } from "@/lib/platform/types";

export default function CreatorOffersPage() {
  const { state } = usePlatform();
  const myOffers = state.offers.filter((o) => o.creatorId === OWN_CREATOR_ID);
  const pending = myOffers.filter((o) => o.status === "pending");
  const accepted = myOffers.filter((o) => o.status === "accepted");
  const skipped = myOffers.filter((o) => o.status === "skipped");

  return (
    <div>
      <p className="eyebrow">CPM offers</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
        Pre-priced offers, no back-and-forth.
      </h1>
      <p className="mt-2 max-w-xl text-sm text-atheo-aubergine-soft">
        Each offer&apos;s price is locked in from CPM × your historical median views for that platform —
        accept or skip, no negotiating.
      </p>

      {myOffers.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-atheo-line bg-atheo-white px-5 py-8 text-center text-sm text-atheo-aubergine-mute">
          No offers yet — check back soon.
        </p>
      ) : (
        <div className="mt-6 flex flex-col gap-8">
          {pending.length > 0 && (
            <Section title="Pending">
              <div className="grid gap-4 sm:grid-cols-2">
                {pending.map((o) => (
                  <PendingOfferCard key={o.id} offer={o} />
                ))}
              </div>
            </Section>
          )}

          {accepted.length > 0 && (
            <Section title="Accepted">
              <div className="grid gap-4 sm:grid-cols-2">
                {accepted.map((o) => (
                  <AcceptedOfferCard key={o.id} offer={o} />
                ))}
              </div>
            </Section>
          )}

          {skipped.length > 0 && (
            <Section title="Skipped">
              <ul className="flex flex-col gap-2">
                {skipped.map((o) => (
                  <li
                    key={o.id}
                    className="flex items-center justify-between rounded-xl border border-atheo-line bg-atheo-white px-4 py-3 text-sm text-atheo-aubergine-mute"
                  >
                    <span>
                      {o.platform} · ${o.bidAmount.toLocaleString()}
                    </span>
                    <span className="text-xs">{formatRelativeTime(o.respondedAt ?? o.createdAt)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="font-display text-sm font-semibold text-atheo-aubergine">{title}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function PendingOfferCard({ offer }: { offer: Offer }) {
  const { state, respondToOffer } = usePlatform();
  const campaign = state.campaigns.find((c) => c.id === offer.campaignId);

  return (
    <div className="rounded-2xl border border-atheo-coral bg-atheo-white p-5 shadow-[0_20px_45px_-28px_rgba(255,69,80,0.45)]">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-atheo-coral">{state.brandUser.name}</p>
          <p className="mt-0.5 font-display text-base font-semibold text-atheo-aubergine">
            {campaign?.name ?? "Campaign"} · {offer.platform}
          </p>
        </div>
        <span className="shrink-0 font-display text-lg font-bold text-atheo-aubergine">
          ${offer.bidAmount.toLocaleString()}
        </span>
      </div>

      <p className="mt-2 text-xs text-atheo-aubergine-mute">
        {offer.cpm} CPM × {formatFollowers(offer.medianViewsSnapshot)} median views · {offer.timelineDays}-day timeline
      </p>
      <p className="mt-3 text-sm text-atheo-aubergine-soft">{offer.deliverableRequirements}</p>
      <p className="mt-2 text-xs font-medium text-atheo-aubergine-mute">{offer.matchScore}% predicted match for this campaign</p>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => respondToOffer(offer.id, "accepted")}
          className="btn-primary inline-flex flex-1 items-center justify-center !py-2 text-sm"
        >
          <Check className="mr-1.5 h-4 w-4" />
          Accept
        </button>
        <button
          type="button"
          onClick={() => respondToOffer(offer.id, "skipped")}
          className="btn-secondary inline-flex flex-1 items-center justify-center !py-2 text-sm"
        >
          <X className="mr-1.5 h-4 w-4" />
          Skip
        </button>
      </div>
    </div>
  );
}

function AcceptedOfferCard({ offer }: { offer: Offer }) {
  const { state, submitOfferContent } = usePlatform();
  const campaign = state.campaigns.find((c) => c.id === offer.campaignId);
  const submission = state.submissions.find((s) => s.offerId === offer.id);
  const analytics = state.analytics.find((a) => a.offerId === offer.id);
  const readyContent = state.content.filter((c) => c.status === "ready");
  const [contentId, setContentId] = useState(readyContent[0]?.id ?? "");

  return (
    <div className="rounded-2xl border border-atheo-line bg-atheo-white p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-atheo-coral">{state.brandUser.name}</p>
          <p className="mt-0.5 font-display text-base font-semibold text-atheo-aubergine">
            {campaign?.name ?? "Campaign"} · {offer.platform}
          </p>
        </div>
        <span className="shrink-0 font-display text-base font-bold text-atheo-aubergine">
          ${offer.bidAmount.toLocaleString()}
        </span>
      </div>
      <p className="mt-2 text-xs text-atheo-aubergine-mute">
        A deal for this offer is also tracked in Creative Space — deliverables, messages, and payment happen there.
      </p>

      <div className="mt-4 border-t border-atheo-hairline pt-4">
        {!submission ? (
          readyContent.length === 0 ? (
            <p className="flex items-center gap-1.5 text-xs text-atheo-aubergine-mute">
              <Upload className="h-3.5 w-3.5" />
              Upload and finish editing content in Creative Space, then submit it here for approval.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              <label className="flex flex-col gap-1.5 text-xs">
                <span className="font-medium text-atheo-aubergine">Submit content for approval</span>
                <select
                  value={contentId}
                  onChange={(e) => setContentId(e.target.value)}
                  className="rounded-lg border border-atheo-line bg-atheo-white px-2 py-1.5 text-xs"
                >
                  {readyContent.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => submitOfferContent(offer.id, contentId)}
                className="btn-primary !px-3 !py-1.5 text-xs"
              >
                Submit for review
              </button>
            </div>
          )
        ) : (
          <SubmissionStatus submission={submission} analytics={analytics} />
        )}
      </div>
    </div>
  );
}

function SubmissionStatus({
  submission,
  analytics,
}: {
  submission: ContentSubmission;
  analytics?: { views: number; clicks: number; conversions: number; roas: number };
}) {
  if (submission.status === "submitted") {
    return (
      <p className="flex items-center gap-1.5 text-xs font-medium text-atheo-aubergine-mute">
        <Clock className="h-3.5 w-3.5" />
        Submitted — awaiting the brand&apos;s review.
      </p>
    );
  }
  if (submission.status === "changes_requested") {
    return (
      <div>
        <p className="flex items-center gap-1.5 text-xs font-medium text-atheo-aubergine">
          <XCircle className="h-3.5 w-3.5 text-atheo-coral" />
          Changes requested
        </p>
        {submission.brandFeedback && <p className="mt-1 text-xs text-atheo-aubergine-soft">&ldquo;{submission.brandFeedback}&rdquo;</p>}
      </div>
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
        Live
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
