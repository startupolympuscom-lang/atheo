"use client";

import { useMemo, useState } from "react";
import { Send, MapPin, CheckCircle2, Clock, XCircle } from "lucide-react";
import { usePlatform } from "@/lib/platform/store";
import { computeBidAmount, computePredictedMatch } from "@/lib/platform/cpm";
import { formatFollowers } from "@/lib/platform/format";
import type { Campaign, DiscoverableCreator, SocialPlatform } from "@/lib/platform/types";

export default function DiscoverCreatorsPage() {
  const { state } = usePlatform();
  const activeCampaigns = state.campaigns.filter((c) => c.status === "active");
  const [campaignId, setCampaignId] = useState(activeCampaigns[0]?.id ?? "");
  const campaign = state.campaigns.find((c) => c.id === campaignId);

  const ranked = useMemo(() => {
    return state.discoverableCreators
      .map((creator) => ({
        creator,
        match: campaign ? computePredictedMatch(creator, campaign.targetNiches) : 0,
      }))
      .sort((a, b) => b.match - a.match);
  }, [state.discoverableCreators, campaign]);

  return (
    <div>
      <p className="eyebrow">Discover</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
        Creators, ranked by predicted match.
      </h1>
      <p className="mt-2 max-w-xl text-sm text-atheo-aubergine-soft">
        Pick a campaign to price offers against its target CPM and see a predicted performance score
        before you spend anything.
      </p>

      {activeCampaigns.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-atheo-line bg-atheo-white px-5 py-8 text-center text-sm text-atheo-aubergine-mute">
          Create an active campaign first on the Campaigns page.
        </p>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium text-atheo-aubergine">Campaign:</span>
            {activeCampaigns.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCampaignId(c.id)}
                className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  campaignId === c.id
                    ? "border-atheo-coral bg-atheo-blush text-atheo-coral"
                    : "border-atheo-line text-atheo-aubergine-mute hover:border-atheo-coral"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {campaign &&
              ranked.map(({ creator, match }) => (
                <CreatorCard key={creator.id} creator={creator} match={match} campaign={campaign} />
              ))}
          </div>
        </>
      )}
    </div>
  );
}

function CreatorCard({ creator, match, campaign }: { creator: DiscoverableCreator; match: number; campaign: Campaign }) {
  const { state, sendOffer } = usePlatform();
  const [composing, setComposing] = useState(false);
  const availablePlatforms = creator.socialAccounts.filter((a) => campaign.targetPlatforms.includes(a.platform));
  const platforms = availablePlatforms.length > 0 ? availablePlatforms : creator.socialAccounts;
  const [platform, setPlatform] = useState<SocialPlatform>(platforms[0]?.platform);
  const account = creator.socialAccounts.find((a) => a.platform === platform);
  const [cpm, setCpm] = useState(campaign.targetCpm);
  const [timelineDays, setTimelineDays] = useState(7);

  const existingOffers = state.offers.filter((o) => o.creatorId === creator.id && o.campaignId === campaign.id);
  const bidPreview = account ? computeBidAmount(cpm, account.medianViews) : 0;

  return (
    <div className="flex flex-col rounded-2xl border border-atheo-line bg-atheo-white p-5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-display text-base font-semibold text-atheo-aubergine">{creator.name}</p>
          <p className="text-xs text-atheo-aubergine-mute">{creator.handle}</p>
        </div>
        <span className="shrink-0 rounded-full border border-atheo-line px-2.5 py-0.5 text-xs font-medium text-atheo-aubergine-mute">
          {match}% match
        </span>
      </div>

      <p className="mt-2 flex items-center gap-1 text-xs text-atheo-aubergine-mute">
        <MapPin className="h-3 w-3" />
        {creator.location}
      </p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {creator.niches.map((n) => (
          <span key={n} className="rounded-full border border-atheo-line px-2 py-0.5 text-xs text-atheo-aubergine-mute">
            {n}
          </span>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-3 text-xs text-atheo-aubergine-soft">
        {creator.socialAccounts.map((a) => (
          <span key={a.platform}>
            {a.platform}: {formatFollowers(a.followers)} · {formatFollowers(a.medianViews)} median views
          </span>
        ))}
      </div>

      {existingOffers.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {existingOffers.map((o) => (
            <OfferStatusPill key={o.id} status={o.status} />
          ))}
        </div>
      )}

      <div className="mt-4 flex-1">
        {composing ? (
          <div className="flex flex-col gap-2 rounded-xl bg-atheo-blush/40 p-3">
            <div className="flex gap-2">
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as SocialPlatform)}
                className="flex-1 rounded-lg border border-atheo-line bg-atheo-white px-2 py-1.5 text-xs"
              >
                {platforms.map((a) => (
                  <option key={a.platform} value={a.platform}>
                    {a.platform}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                value={cpm}
                onChange={(e) => setCpm(Number(e.target.value) || 1)}
                className="w-20 rounded-lg border border-atheo-line bg-atheo-white px-2 py-1.5 text-xs"
                title="CPM"
              />
              <input
                type="number"
                min={1}
                value={timelineDays}
                onChange={(e) => setTimelineDays(Number(e.target.value) || 1)}
                className="w-16 rounded-lg border border-atheo-line bg-atheo-white px-2 py-1.5 text-xs"
                title="Timeline (days)"
              />
            </div>
            <p className="text-xs font-semibold text-atheo-aubergine">
              Offer preview: ${bidPreview.toLocaleString()} ({cpm} CPM × {formatFollowers(account?.medianViews ?? 0)} median views)
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  sendOffer({
                    campaignId: campaign.id,
                    creatorId: creator.id,
                    platform,
                    cpm,
                    timelineDays,
                    deliverableRequirements: campaign.deliverableRequirements,
                  });
                  setComposing(false);
                }}
                className="btn-primary inline-flex !px-3 !py-1.5 text-xs"
              >
                <Send className="mr-1.5 h-3.5 w-3.5" />
                Send offer
              </button>
              <button type="button" onClick={() => setComposing(false)} className="btn-secondary !px-3 !py-1.5 text-xs">
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setComposing(true)} className="btn-secondary w-full !py-2 text-sm">
            Send offer
          </button>
        )}
      </div>
    </div>
  );
}

function OfferStatusPill({ status }: { status: "pending" | "accepted" | "skipped" }) {
  if (status === "pending")
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-atheo-line px-2 py-0.5 text-xs text-atheo-aubergine-mute">
        <Clock className="h-3 w-3" /> Pending
      </span>
    );
  if (status === "accepted")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-atheo-blush px-2 py-0.5 text-xs text-atheo-coral">
        <CheckCircle2 className="h-3 w-3" /> Accepted
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-atheo-line px-2 py-0.5 text-xs text-atheo-aubergine-mute">
      <XCircle className="h-3 w-3" /> Skipped
    </span>
  );
}
