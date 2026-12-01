"use client";

import { useRouter } from "next/navigation";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Header } from "@/components/layout/Header";
import {
  creatorOnboardingSchema,
  NICHE_OPTIONS,
  SOCIAL_PLATFORMS,
  type CreatorOnboardingInput,
} from "@/lib/validation/onboarding";
import { submitCreatorOnboarding } from "../actions";

const inputClass =
  "w-full rounded-xl border border-atheo-line bg-atheo-white px-4 py-2.5 text-sm text-atheo-aubergine placeholder:text-atheo-aubergine-mute focus:border-atheo-coral focus:outline-none";

export default function CreatorOnboardingPage() {
  const router = useRouter();
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<CreatorOnboardingInput>({
    resolver: zodResolver(creatorOnboardingSchema),
    defaultValues: {
      displayName: "",
      bio: "",
      country: "",
      city: "",
      niches: [],
      socialPlatform: "instagram",
      socialHandle: "",
      socialFollowers: 0,
    },
  });

  async function onSubmit(values: CreatorOnboardingInput) {
    const result = await submitCreatorOnboarding(values);
    if (!result.ok) {
      setError("root", { message: result.error });
      return;
    }
    router.push("/onboarding/complete");
  }

  return (
    <>
      <Header />
      <main className="flex flex-1 items-center justify-center bg-atheo-blush px-6 py-16 md:py-24">
        <div className="w-full max-w-lg rounded-[2rem] border border-atheo-line bg-atheo-white p-8 sm:p-10">
          <p className="eyebrow">Creator profile</p>
          <h1 className="mt-3 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            Tell brands who you are.
          </h1>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-5">
            <Field label="Display name" error={errors.displayName?.message}>
              <input {...register("displayName")} className={inputClass} autoComplete="name" />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Country" error={errors.country?.message}>
                <input {...register("country")} className={inputClass} />
              </Field>
              <Field label="City" error={errors.city?.message}>
                <input {...register("city")} className={inputClass} />
              </Field>
            </div>
            <Field label="Bio" error={errors.bio?.message}>
              <textarea {...register("bio")} rows={3} className={inputClass} />
            </Field>

            <Controller
              control={control}
              name="niches"
              render={({ field }) => (
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-atheo-aubergine-mute">Niches</span>
                  <div className="flex flex-wrap gap-2">
                    {NICHE_OPTIONS.map((niche) => {
                      const active = field.value.includes(niche);
                      return (
                        <button
                          key={niche}
                          type="button"
                          onClick={() =>
                            field.onChange(active ? field.value.filter((n) => n !== niche) : [...field.value, niche])
                          }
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
                  {errors.niches && <p className="mt-1.5 text-xs text-atheo-coral">{errors.niches.message}</p>}
                </div>
              )}
            />

            <div className="grid gap-5 sm:grid-cols-3">
              <Field label="Platform" error={errors.socialPlatform?.message}>
                <select {...register("socialPlatform")} className={inputClass}>
                  {SOCIAL_PLATFORMS.map((p) => (
                    <option key={p} value={p}>
                      {p[0].toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Handle" error={errors.socialHandle?.message}>
                <input {...register("socialHandle")} placeholder="@handle" className={inputClass} />
              </Field>
              <Field label="Followers" error={errors.socialFollowers?.message}>
                <input
                  type="number"
                  min={0}
                  {...register("socialFollowers", { valueAsNumber: true })}
                  className={inputClass}
                />
              </Field>
            </div>

            {errors.root && <p className="text-sm text-atheo-coral">{errors.root.message}</p>}

            <button type="submit" disabled={isSubmitting} className="btn-primary mt-2 w-full disabled:opacity-60">
              {isSubmitting ? "Saving…" : "Save and continue"}
            </button>
          </form>
        </div>
      </main>
    </>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block text-left">
      <span className="mb-1.5 block text-xs font-medium text-atheo-aubergine-mute">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-atheo-coral">{error}</span>}
    </label>
  );
}
