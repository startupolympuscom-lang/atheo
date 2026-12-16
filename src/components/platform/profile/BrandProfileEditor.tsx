"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateMyBrandProfile } from "@/app/platform/profile/actions";
import type { brandProfiles } from "@/db/schema";

type BrandProfileRow = typeof brandProfiles.$inferSelect;

const inputClass =
  "w-full rounded-xl border border-atheo-line bg-atheo-white px-4 py-2.5 text-sm text-atheo-aubergine placeholder:text-atheo-aubergine-mute focus:border-atheo-coral focus:outline-none";

export function BrandProfileEditor({ profile }: { profile: BrandProfileRow }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [form, setForm] = useState({
    companyName: profile.companyName,
    website: profile.website ?? "",
    industry: profile.industry ?? "",
    country: profile.country ?? "",
    description: profile.description ?? "",
  });
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
    setDirty(true);
    setSaved(false);
  }

  function handleSave() {
    setError(null);
    startTransition(async () => {
      const result = await updateMyBrandProfile(form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDirty(false);
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <div className="max-w-2xl">
      <p className="eyebrow">Your brand profile</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
        Tell creators about {profile.companyName || "your company"}.
      </h1>

      <div className="mt-8 rounded-2xl border border-atheo-line bg-atheo-white p-6 sm:p-8">
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Company name">
            <input
              value={form.companyName}
              onChange={(e) => set("companyName", e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Website">
            <input value={form.website} onChange={(e) => set("website", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Industry">
            <input value={form.industry} onChange={(e) => set("industry", e.target.value)} className={inputClass} />
          </Field>
          <Field label="Country">
            <input value={form.country} onChange={(e) => set("country", e.target.value)} className={inputClass} />
          </Field>
        </div>
        <div className="mt-5">
          <Field label="Description">
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>

        {error && <p className="mt-4 text-sm text-atheo-coral">{error}</p>}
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

      <p className="mt-8 text-sm text-atheo-aubergine-mute">
        The full Brand Studio dashboard (campaigns, creator discovery, collaborations) arrives in the next
        build phase.
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-left">
      <span className="mb-1.5 block text-xs font-medium text-atheo-aubergine-mute">{label}</span>
      {children}
    </label>
  );
}
