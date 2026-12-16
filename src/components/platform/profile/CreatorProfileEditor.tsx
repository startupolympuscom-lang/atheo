"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Camera } from "lucide-react";
import { Avatar } from "@/components/platform/Avatar";
import { fileToSquareDataUrl } from "@/lib/platform/image-utils";
import { NICHE_OPTIONS, SOCIAL_PLATFORMS } from "@/lib/validation/onboarding";
import { updateMyCreatorProfile, updateMyAvatar, addMySocialAccount } from "@/app/platform/profile/actions";
import type { creatorProfiles, creatorSocialAccounts } from "@/db/schema";

type CreatorProfileRow = typeof creatorProfiles.$inferSelect;
type SocialAccountRow = typeof creatorSocialAccounts.$inferSelect;
type Niche = (typeof NICHE_OPTIONS)[number];

function toValidNiches(niches: string[]): Niche[] {
  const valid = new Set<string>(NICHE_OPTIONS);
  return niches.filter((n): n is Niche => valid.has(n));
}

const inputClass =
  "w-full rounded-xl border border-atheo-line bg-atheo-white px-4 py-2.5 text-sm text-atheo-aubergine placeholder:text-atheo-aubergine-mute focus:border-atheo-coral focus:outline-none";

function initialsFrom(name: string) {
  return (
    name
      .split(" ")
      .map((w) => w[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

export function CreatorProfileEditor({
  profile,
  socialAccounts,
}: {
  profile: CreatorProfileRow;
  socialAccounts: SocialAccountRow[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    displayName: profile.displayName,
    bio: profile.bio ?? "",
    country: profile.country ?? "",
    city: profile.city ?? "",
    niches: toValidNiches(profile.niches),
  });
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  const [addingPlatform, setAddingPlatform] = useState(false);
  const [newPlatform, setNewPlatform] = useState<(typeof SOCIAL_PLATFORMS)[number] | "">("");
  const [newHandle, setNewHandle] = useState("");
  const [newFollowers, setNewFollowers] = useState("");

  const availablePlatforms = SOCIAL_PLATFORMS.filter((p) => !socialAccounts.some((a) => a.platform === p));

  function set<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
    setSaved(false);
  }

  function toggleNiche(niche: Niche) {
    const has = form.niches.includes(niche);
    set("niches", has ? form.niches.filter((n) => n !== niche) : [...form.niches, niche]);
  }

  function handleSave() {
    setSaveError(null);
    startTransition(async () => {
      const result = await updateMyCreatorProfile(form);
      if (!result.ok) {
        setSaveError(result.error);
        return;
      }
      setDirty(false);
      setSaved(true);
      router.refresh();
    });
  }

  async function handleAvatarChange(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAvatarError("Please choose an image file.");
      return;
    }
    let dataUrl: string;
    try {
      dataUrl = await fileToSquareDataUrl(file);
    } catch {
      setAvatarError("Couldn't read that image — try a different file.");
      return;
    }
    startTransition(async () => {
      const result = await updateMyAvatar(dataUrl);
      if (!result.ok) {
        setAvatarError(result.error);
        return;
      }
      setAvatarError(null);
      router.refresh();
    });
  }

  function handleAddPlatform() {
    if (!newPlatform || !newHandle.trim()) return;
    startTransition(async () => {
      const result = await addMySocialAccount({
        platform: newPlatform,
        handle: newHandle.trim(),
        followerCount: Math.max(0, Number(newFollowers) || 0),
      });
      if (result.ok) {
        setAddingPlatform(false);
        setNewPlatform("");
        setNewHandle("");
        setNewFollowers("");
        router.refresh();
      }
    });
  }

  return (
    <div className="max-w-3xl">
      <p className="eyebrow">Your profile</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
        Tell brands who you are.
      </h1>

      <div className="mt-8 rounded-2xl border border-atheo-line bg-atheo-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <div className="group relative shrink-0">
            <Avatar url={profile.avatarUrl} initials={initialsFrom(profile.displayName)} size={84} />
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              aria-label="Change profile photo"
              className="absolute inset-0 flex items-center justify-center rounded-full bg-atheo-aubergine/0 text-atheo-white opacity-0 transition-all group-hover:bg-atheo-aubergine/50 group-hover:opacity-100"
            >
              <Camera className="h-6 w-6" />
            </button>
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => handleAvatarChange(e.target.files?.[0])}
            />
          </div>
          <div>
            <button
              type="button"
              onClick={() => avatarInputRef.current?.click()}
              className="text-sm font-semibold text-atheo-coral hover:text-atheo-aubergine"
            >
              {profile.avatarUrl ? "Change photo" : "Upload photo"}
            </button>
            {avatarError && <p className="mt-1 text-xs text-atheo-coral">{avatarError}</p>}
          </div>
        </div>

        <div className="mt-6 grid gap-5 border-t border-atheo-hairline pt-6 sm:grid-cols-2">
          <Field label="Display name">
            <input
              value={form.displayName}
              onChange={(e) => set("displayName", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Country">
            <input value={form.country} onChange={(e) => set("country", e.target.value)} className={inputClass} />
          </Field>
          <Field label="City" full>
            <input value={form.city} onChange={(e) => set("city", e.target.value)} className={inputClass} />
          </Field>
        </div>

        <div className="mt-5">
          <span className="mb-1.5 block text-xs font-medium text-atheo-aubergine-mute">Niches</span>
          <div className="flex flex-wrap gap-2">
            {NICHE_OPTIONS.map((niche) => {
              const active = form.niches.includes(niche);
              return (
                <button
                  key={niche}
                  type="button"
                  onClick={() => toggleNiche(niche)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "border-atheo-coral bg-atheo-blush text-atheo-coral"
                      : "border-atheo-line text-atheo-aubergine-mute hover:border-atheo-coral"
                  }`}
                >
                  {niche}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-5">
          <Field label="Bio">
            <textarea rows={3} value={form.bio} onChange={(e) => set("bio", e.target.value)} className={inputClass} />
          </Field>
        </div>

        {saveError && <p className="mt-4 text-sm text-atheo-coral">{saveError}</p>}
        {saved && !dirty && <p className="mt-4 text-sm font-medium text-atheo-coral">Saved.</p>}

        <button
          type="button"
          onClick={handleSave}
          disabled={!dirty || isPending}
          className="btn-primary mt-6 disabled:opacity-40"
        >
          {isPending ? "Saving…" : "Save changes"}
        </button>
      </div>

      <div className="mt-10 flex items-center justify-between">
        <p className="font-display text-sm font-semibold text-atheo-aubergine">Follower counts</p>
        {availablePlatforms.length > 0 && (
          <button
            type="button"
            onClick={() => setAddingPlatform((v) => !v)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-atheo-coral hover:text-atheo-aubergine"
          >
            <Plus className="h-4 w-4" />
            Add platform
          </button>
        )}
      </div>
      <p className="mt-1 text-xs text-atheo-aubergine-mute">
        Self-reported until a verified analytics connection exists.
      </p>

      {addingPlatform && (
        <div className="mt-3 flex flex-col gap-3 rounded-2xl border border-atheo-line bg-atheo-blush/40 p-4 sm:flex-row sm:items-end">
          <Field label="Platform">
            <select
              value={newPlatform}
              onChange={(e) => setNewPlatform(e.target.value as (typeof SOCIAL_PLATFORMS)[number])}
              className={inputClass}
            >
              <option value="">Select…</option>
              {availablePlatforms.map((p) => (
                <option key={p} value={p}>
                  {p[0].toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Handle">
            <input value={newHandle} onChange={(e) => setNewHandle(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Followers">
            <input
              type="number"
              min={0}
              value={newFollowers}
              onChange={(e) => setNewFollowers(e.target.value)}
              className={inputClass}
            />
          </Field>
          <button
            type="button"
            onClick={handleAddPlatform}
            disabled={isPending}
            className="btn-primary shrink-0 disabled:opacity-40"
          >
            Add
          </button>
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {socialAccounts.map((account) => (
          <div key={account.id} className="rounded-2xl border border-atheo-line bg-atheo-white p-5">
            <span className="font-display text-sm font-semibold text-atheo-aubergine">
              {account.platform[0].toUpperCase() + account.platform.slice(1)}
            </span>
            <p className="mt-3 truncate text-sm text-atheo-aubergine-mute">{account.handle}</p>
            <div className="mt-3">
              <span className="font-display text-xl font-bold text-atheo-aubergine">
                {account.followerCount.toLocaleString()}
              </span>
              <span className="ml-1.5 text-xs text-atheo-aubergine-mute">followers</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-left ${full ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-medium text-atheo-aubergine-mute">{label}</span>
      {children}
    </label>
  );
}
