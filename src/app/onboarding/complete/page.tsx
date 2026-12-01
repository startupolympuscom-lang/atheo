import Link from "next/link";
import { eq } from "drizzle-orm";
import { CheckCircle2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { getDb } from "@/db/client";
import { brandProfiles, creatorProfiles, creatorSocialAccounts } from "@/db/schema";
import { getServerSession } from "@/lib/auth-server";
import { ROUTES } from "@/lib/routes";

// Renders the signed-in user's own profile — must never be statically
// cached (see the same note on /admin/page.tsx).
export const dynamic = "force-dynamic";

export default async function OnboardingCompletePage() {
  const session = await getServerSession();

  if (!session) {
    return (
      <>
        <Header />
        <main className="flex flex-1 items-center justify-center bg-atheo-blush px-6 py-20 text-center">
          <div>
            <p className="text-atheo-aubergine-soft">Please sign in to view this page.</p>
            <Link href={ROUTES.signIn} className="btn-primary mt-6 inline-flex">
              Sign in
            </Link>
          </div>
        </main>
      </>
    );
  }

  const db = getDb();
  const [brand] = await db.select().from(brandProfiles).where(eq(brandProfiles.userId, session.user.id)).limit(1);
  const [creator] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, session.user.id))
    .limit(1);

  const socialAccounts = creator
    ? await db.select().from(creatorSocialAccounts).where(eq(creatorSocialAccounts.creatorProfileId, creator.id))
    : [];

  return (
    <>
      <Header />
      <main className="flex flex-1 items-center justify-center bg-atheo-blush px-6 py-16 md:py-24">
        <div className="w-full max-w-lg rounded-[2rem] border border-atheo-line bg-atheo-white p-8 text-center sm:p-10">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-atheo-blush text-atheo-coral">
            <CheckCircle2 className="h-7 w-7" />
          </span>
          <h1 className="mt-5 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            You&apos;re saved to the database.
          </h1>
          <p className="mt-3 text-sm text-atheo-aubergine-soft">
            This is read straight back from Postgres, not local storage — proof your profile actually
            persisted.
          </p>

          {brand && (
            <div className="mt-8 rounded-2xl bg-atheo-blush/50 p-5 text-left text-sm">
              <p className="font-display font-semibold text-atheo-aubergine">{brand.companyName}</p>
              <p className="mt-1 text-atheo-aubergine-soft">
                {[brand.industry, brand.country].filter(Boolean).join(" · ") || "No details yet"}
              </p>
              {brand.website && <p className="mt-1 text-atheo-aubergine-mute">{brand.website}</p>}
            </div>
          )}

          {creator && (
            <div className="mt-8 rounded-2xl bg-atheo-blush/50 p-5 text-left text-sm">
              <p className="font-display font-semibold text-atheo-aubergine">{creator.displayName}</p>
              <p className="mt-1 text-atheo-aubergine-soft">
                {[creator.city, creator.country].filter(Boolean).join(", ") || "No location yet"}
              </p>
              {creator.niches.length > 0 && (
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {creator.niches.map((n) => (
                    <span
                      key={n}
                      className="rounded-full border border-atheo-coral/30 bg-atheo-white px-2.5 py-0.5 text-xs font-medium text-atheo-coral"
                    >
                      {n}
                    </span>
                  ))}
                </p>
              )}
              {socialAccounts.map((acc) => (
                <p key={acc.id} className="mt-2 text-atheo-aubergine-mute">
                  {acc.platform} · {acc.handle} · {acc.followerCount.toLocaleString()} followers
                </p>
              ))}
            </div>
          )}

          {!brand && !creator && (
            <p className="mt-8 text-sm text-atheo-aubergine-mute">
              No profile found yet — something didn&apos;t save. Try the onboarding flow again.
            </p>
          )}

          <p className="mt-8 text-xs text-atheo-aubergine-mute">
            The full Studio dashboard (campaigns, collaborations, earnings) lands in the next build phase.
          </p>
          <Link href={ROUTES.home} className="btn-secondary mt-6 inline-flex">
            Back to Atheo
          </Link>
        </div>
      </main>
    </>
  );
}
