"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Building2, Sparkles } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { authClient } from "@/lib/auth-client";
import { ROUTES } from "@/lib/routes";

export default function OnboardingPage() {
  const { data: session, isPending } = authClient.useSession();
  const router = useRouter();

  useEffect(() => {
    if (!isPending && !session) router.replace(ROUTES.signIn);
  }, [isPending, session, router]);

  if (isPending || !session) {
    return (
      <>
        <Header />
        <main className="flex flex-1 items-center justify-center bg-atheo-blush px-6 py-20">
          <p className="text-sm text-atheo-aubergine-mute">Loading…</p>
        </main>
      </>
    );
  }

  return (
    <>
      <Header />
      <main className="flex flex-1 items-center justify-center bg-atheo-blush px-6 py-20 md:py-28">
        <div className="w-full max-w-2xl text-center">
          <p className="eyebrow">Welcome to Atheo</p>
          <h1 className="mt-4 font-display text-3xl font-bold text-atheo-aubergine sm:text-4xl">
            How will you use Atheo?
          </h1>
          <p className="mt-4 text-atheo-aubergine-soft">
            Choose the account type that fits — you can always reach out if something changes.
          </p>

          <div className="mt-10 grid gap-5 sm:grid-cols-2">
            <Link
              href="/onboarding/brand"
              className="group rounded-[2rem] border border-atheo-line bg-atheo-white p-8 text-left transition-colors hover:border-atheo-coral"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-atheo-blush text-atheo-coral">
                <Building2 className="h-6 w-6" />
              </span>
              <p className="mt-5 font-display text-lg font-bold text-atheo-aubergine">I&apos;m a Brand</p>
              <p className="mt-2 text-sm text-atheo-aubergine-soft">
                Discover creators, run campaigns and manage collaborations.
              </p>
            </Link>

            <Link
              href="/onboarding/creator"
              className="group rounded-[2rem] border border-atheo-line bg-atheo-white p-8 text-left transition-colors hover:border-atheo-coral"
            >
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-atheo-blush text-atheo-coral">
                <Sparkles className="h-6 w-6" />
              </span>
              <p className="mt-5 font-display text-lg font-bold text-atheo-aubergine">I&apos;m a Creator</p>
              <p className="mt-2 text-sm text-atheo-aubergine-soft">
                Build a profile, browse opportunities and manage brand relationships.
              </p>
            </Link>
          </div>

          <p className="mt-8 text-xs text-atheo-aubergine-mute">
            Managed representation isn&apos;t selected here — it&apos;s assigned by the Atheo team after review.
          </p>
        </div>
      </main>
    </>
  );
}
