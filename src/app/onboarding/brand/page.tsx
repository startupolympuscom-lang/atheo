"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Header } from "@/components/layout/Header";
import { brandOnboardingSchema, type BrandOnboardingInput } from "@/lib/validation/onboarding";
import { submitBrandOnboarding } from "../actions";

const inputClass =
  "w-full rounded-xl border border-atheo-line bg-atheo-white px-4 py-2.5 text-sm text-atheo-aubergine placeholder:text-atheo-aubergine-mute focus:border-atheo-coral focus:outline-none";

export default function BrandOnboardingPage() {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BrandOnboardingInput>({
    resolver: zodResolver(brandOnboardingSchema),
    defaultValues: { companyName: "", website: "", industry: "", country: "", description: "" },
  });

  async function onSubmit(values: BrandOnboardingInput) {
    const result = await submitBrandOnboarding(values);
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
          <p className="eyebrow">Brand profile</p>
          <h1 className="mt-3 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            Tell us about your company.
          </h1>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-8 flex flex-col gap-5">
            <Field label="Company name" error={errors.companyName?.message}>
              <input {...register("companyName")} className={inputClass} autoComplete="organization" />
            </Field>
            <Field label="Website" error={errors.website?.message}>
              <input {...register("website")} placeholder="https://" className={inputClass} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Industry" error={errors.industry?.message}>
                <input {...register("industry")} className={inputClass} />
              </Field>
              <Field label="Country" error={errors.country?.message}>
                <input {...register("country")} className={inputClass} />
              </Field>
            </div>
            <Field label="Description" error={errors.description?.message}>
              <textarea {...register("description")} rows={3} className={inputClass} />
            </Field>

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
