import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { brandProfiles, creatorProfiles, creatorSocialAccounts } from "@/db/schema";
import { getServerSession } from "@/lib/auth-server";
import { ROUTES } from "@/lib/routes";
import { CreatorProfileEditor } from "@/components/platform/profile/CreatorProfileEditor";
import { BrandProfileEditor } from "@/components/platform/profile/BrandProfileEditor";

// Renders the signed-in user's own profile — must never be statically
// cached (same reasoning as /admin and /onboarding/complete).
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await getServerSession();
  if (!session) redirect(ROUTES.signIn);

  const db = getDb();

  const [creator] = await db
    .select()
    .from(creatorProfiles)
    .where(eq(creatorProfiles.userId, session.user.id))
    .limit(1);

  if (creator) {
    const socialAccounts = await db
      .select()
      .from(creatorSocialAccounts)
      .where(eq(creatorSocialAccounts.creatorProfileId, creator.id));
    return <CreatorProfileEditor profile={creator} socialAccounts={socialAccounts} />;
  }

  const [brand] = await db.select().from(brandProfiles).where(eq(brandProfiles.userId, session.user.id)).limit(1);
  if (brand) {
    return <BrandProfileEditor profile={brand} />;
  }

  redirect("/onboarding");
}
