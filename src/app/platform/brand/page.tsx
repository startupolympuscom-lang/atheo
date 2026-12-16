"use client";

import Link from "next/link";
import { Target, Search, Inbox, ArrowRight, Wallet, Clock, FileCheck2 } from "lucide-react";
import { usePlatform } from "@/lib/platform/store";
import { formatRelativeTime } from "@/lib/platform/format";

export default function BrandDashboard() {
  const { state } = usePlatform();
  const { campaigns, offers, submissions, brandUser } = state;

  const activeCampaigns = campaigns.filter((c) => c.status === "active").length;
  const totalSpend = campaigns.reduce((sum, c) => sum + c.spent, 0);
  const pendingOffers = offers.filter((o) => o.status === "pending").length;
  const reviewsNeeded = submissions.filter((s) => s.status === "submitted").length;

  const stats = [
    { label: "Active campaigns", value: String(activeCampaigns), icon: Target },
    { label: "Total spend", value: `$${totalSpend.toLocaleString()}`, icon: Wallet },
    { label: "Offers awaiting response", value: String(pendingOffers), icon: Clock },
    { label: "Submissions to review", value: String(reviewsNeeded), icon: FileCheck2 },
  ];

  const quickLinks = [
    {
      href: "/platform/brand/campaigns",
      label: "Campaigns",
      icon: Target,
      description: "Set a CPM target and budget, and launch a new campaign.",
    },
    {
      href: "/platform/brand/discover",
      label: "Discover Creators",
      icon: Search,
      description: "Browse creators with predicted match scores and send pre-priced offers.",
    },
    {
      href: "/platform/brand/offers",
      label: "Offers & Reviews",
      icon: Inbox,
      description: "Track offer responses, review submitted content, and watch analytics roll in.",
    },
  ];

  const recentOffers = offers.slice(0, 6);

  return (
    <div>
      <p className="eyebrow">Overview</p>
      <h1 className="mt-1 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
        Welcome back, {brandUser.name}.
      </h1>
      <p className="mt-3 max-w-xl text-sm text-atheo-aubergine-soft">
        This is the brand side of the same live demo — pricing is standardized CPM × a creator&apos;s
        historical median views, not negotiated deal by deal.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-atheo-line bg-atheo-white p-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-atheo-blush text-atheo-coral">
              <stat.icon className="h-[18px] w-[18px]" />
            </span>
            <p className="mt-4 font-display text-2xl font-bold text-atheo-aubergine">{stat.value}</p>
            <p className="mt-1 text-xs font-medium text-atheo-aubergine-mute">{stat.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div>
          <p className="font-display text-sm font-semibold text-atheo-aubergine">Recent offers</p>
          <div className="mt-4 overflow-hidden rounded-2xl border border-atheo-line bg-atheo-white">
            {recentOffers.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-atheo-aubergine-mute">
                No offers yet — try Discover Creators.
              </p>
            ) : (
              <ul>
                {recentOffers.map((o) => {
                  const creator = state.discoverableCreators.find((c) => c.id === o.creatorId);
                  return (
                    <li key={o.id} className="flex items-start gap-3 border-b border-atheo-hairline px-5 py-4 last:border-0">
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-atheo-aubergine">
                          {creator?.name ?? "Unknown creator"} · {o.platform}
                        </p>
                        <p className="mt-0.5 text-xs text-atheo-aubergine-soft">
                          ${o.bidAmount.toLocaleString()} · {o.matchScore}% match ·{" "}
                          <span className="capitalize">{o.status}</span>
                        </p>
                      </div>
                      <span className="shrink-0 text-xs text-atheo-aubergine-mute">{formatRelativeTime(o.createdAt)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>

        <div>
          <p className="font-display text-sm font-semibold text-atheo-aubergine">Jump back in</p>
          <div className="mt-4 flex flex-col gap-3">
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group rounded-2xl border border-atheo-line bg-atheo-white p-5 transition-colors hover:border-atheo-coral"
              >
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-atheo-blush text-atheo-coral">
                    <link.icon className="h-[18px] w-[18px]" />
                  </span>
                  <ArrowRight className="h-4 w-4 text-atheo-aubergine-mute transition-transform group-hover:translate-x-1 group-hover:text-atheo-coral" />
                </div>
                <p className="mt-3 font-display text-sm font-semibold text-atheo-aubergine">{link.label}</p>
                <p className="mt-1 text-xs text-atheo-aubergine-soft">{link.description}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
