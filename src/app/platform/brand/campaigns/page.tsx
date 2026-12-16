"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { usePlatform } from "@/lib/platform/store";
import { formatRelativeTime } from "@/lib/platform/format";
import type { BrandCategory, SocialPlatform } from "@/lib/platform/types";

const NICHES: BrandCategory[] = ["Beauty", "Fashion", "Lifestyle", "UGC"];
const PLATFORMS: SocialPlatform[] = ["Instagram", "TikTok", "YouTube", "X"];

export default function BrandCampaignsPage() {
  const { state } = usePlatform();
  const [composing, setComposing] = useState(false);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Campaigns</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            Run always-on CPM campaigns.
          </h1>
          <p className="mt-2 max-w-xl text-sm text-atheo-aubergine-soft">
            Set a target CPM and budget once — every offer you send from this campaign is priced
            automatically from it.
          </p>
        </div>
        <button type="button" onClick={() => setComposing(true)} className="btn-primary inline-flex !px-4 !py-2 text-sm">
          <Plus className="mr-1.5 h-4 w-4" />
          New campaign
        </button>
      </div>

      {composing && <CampaignForm onClose={() => setComposing(false)} />}

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {state.campaigns.map((c) => {
          const offerCount = state.offers.filter((o) => o.campaignId === c.id).length;
          const pct = c.budget > 0 ? Math.min(100, Math.round((c.spent / c.budget) * 100)) : 0;
          return (
            <div key={c.id} className="rounded-2xl border border-atheo-line bg-atheo-white p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="font-display text-base font-semibold text-atheo-aubergine">{c.name}</p>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                    c.status === "active"
                      ? "bg-atheo-blush text-atheo-coral"
                      : "border border-atheo-line text-atheo-aubergine-mute"
                  }`}
                >
                  {c.status}
                </span>
              </div>
              <p className="mt-2 text-sm text-atheo-aubergine-soft">{c.brief}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {c.targetNiches.map((n) => (
                  <span key={n} className="rounded-full border border-atheo-line px-2 py-0.5 text-xs text-atheo-aubergine-mute">
                    {n}
                  </span>
                ))}
                {c.targetPlatforms.map((p) => (
                  <span key={p} className="rounded-full border border-atheo-line px-2 py-0.5 text-xs text-atheo-aubergine-mute">
                    {p}
                  </span>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between text-xs text-atheo-aubergine-mute">
                <span>Target CPM: ${c.targetCpm}</span>
                <span>{offerCount} offer{offerCount === 1 ? "" : "s"} sent</span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-atheo-blush/50">
                  <div className="h-full rounded-full bg-gradient-to-r from-atheo-coral to-atheo-apricot" style={{ width: `${pct}%` }} />
                </div>
                <span className="shrink-0 text-xs font-semibold text-atheo-aubergine">
                  ${c.spent.toLocaleString()} / ${c.budget.toLocaleString()}
                </span>
              </div>
              <p className="mt-3 text-xs text-atheo-aubergine-mute">Created {formatRelativeTime(c.createdAt)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CampaignForm({ onClose }: { onClose: () => void }) {
  const { createCampaign } = usePlatform();
  const [name, setName] = useState("");
  const [brief, setBrief] = useState("");
  const [niches, setNiches] = useState<BrandCategory[]>([]);
  const [platforms, setPlatforms] = useState<SocialPlatform[]>([]);
  const [targetCpm, setTargetCpm] = useState(30);
  const [budget, setBudget] = useState(5000);
  const [deliverableRequirements, setDeliverableRequirements] = useState("1 Instagram Reel + 2 Stories");

  const valid = name.trim().length > 0 && niches.length > 0 && platforms.length > 0;

  function toggle<T>(list: T[], setList: (v: T[]) => void, value: T) {
    setList(list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
  }

  return (
    <div className="mt-6 rounded-2xl border border-atheo-line bg-atheo-white p-5">
      <div className="flex items-center justify-between">
        <p className="font-display text-sm font-semibold text-atheo-aubergine">New campaign</p>
        <button type="button" onClick={onClose} aria-label="Close" className="text-atheo-aubergine-mute hover:text-atheo-coral">
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-atheo-aubergine">Campaign name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Spring Glow Launch"
            className="rounded-xl border border-atheo-line bg-atheo-white px-3 py-2 text-sm focus:border-atheo-coral focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-atheo-aubergine">Deliverables</span>
          <input
            value={deliverableRequirements}
            onChange={(e) => setDeliverableRequirements(e.target.value)}
            className="rounded-xl border border-atheo-line bg-atheo-white px-3 py-2 text-sm focus:border-atheo-coral focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm sm:col-span-2">
          <span className="font-medium text-atheo-aubergine">Brief</span>
          <textarea
            rows={2}
            value={brief}
            onChange={(e) => setBrief(e.target.value)}
            placeholder="What's the campaign about?"
            className="rounded-xl border border-atheo-line bg-atheo-white px-3 py-2 text-sm focus:border-atheo-coral focus:outline-none"
          />
        </label>

        <div className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-atheo-aubergine">Target niches</span>
          <div className="flex flex-wrap gap-2">
            {NICHES.map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => toggle(niches, setNiches, n)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  niches.includes(n) ? "border-atheo-coral bg-atheo-blush text-atheo-coral" : "border-atheo-line text-atheo-aubergine-mute"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-atheo-aubergine">Target platforms</span>
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => toggle(platforms, setPlatforms, p)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  platforms.includes(p) ? "border-atheo-coral bg-atheo-blush text-atheo-coral" : "border-atheo-line text-atheo-aubergine-mute"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-atheo-aubergine">Target CPM ($)</span>
          <input
            type="number"
            min={1}
            value={targetCpm}
            onChange={(e) => setTargetCpm(Number(e.target.value) || 1)}
            className="rounded-xl border border-atheo-line bg-atheo-white px-3 py-2 text-sm focus:border-atheo-coral focus:outline-none"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium text-atheo-aubergine">Budget ($)</span>
          <input
            type="number"
            min={1}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value) || 1)}
            className="rounded-xl border border-atheo-line bg-atheo-white px-3 py-2 text-sm focus:border-atheo-coral focus:outline-none"
          />
        </label>
      </div>

      <div className="mt-4 flex gap-2">
        <button
          type="button"
          disabled={!valid}
          onClick={() => {
            createCampaign({ name, brief: brief || `${name} creator partnerships.`, targetNiches: niches, targetPlatforms: platforms, targetCpm, budget, deliverableRequirements });
            onClose();
          }}
          className="btn-primary !px-4 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
        >
          Launch campaign
        </button>
        <button type="button" onClick={onClose} className="btn-secondary !px-4 !py-2 text-sm">
          Cancel
        </button>
      </div>
    </div>
  );
}
