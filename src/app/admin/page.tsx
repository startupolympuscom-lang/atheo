import Link from "next/link";
import { redirect } from "next/navigation";
import { desc } from "drizzle-orm";
import { Header } from "@/components/layout/Header";
import { getDb } from "@/db/client";
import { auditLogs, brandProfiles, creatorProfiles } from "@/db/schema";
import { requireRole } from "@/lib/rbac";
import { ROUTES } from "@/lib/routes";

export const metadata = { title: "Admin — Atheo" };
// Renders per-user authorized data — must never be statically cached,
// regardless of whether a dynamic API happens to run this build (e.g. if
// AUTH_URL is unset, getServerSession short-circuits before calling
// headers(), which would otherwise let this slip through as static).
export const dynamic = "force-dynamic";

/**
 * Admin foundation (Phase 1): read-only visibility into what's registered,
 * gated by a real server-side role check. Moderation actions, talent
 * manager assignment, financial reporting and the rest of Module K land
 * in later phases — this is deliberately just the foundation, not the
 * full console.
 */
export default async function AdminPage() {
  let authorized: boolean;
  try {
    await requireRole(["admin"]);
    authorized = true;
  } catch (err) {
    if (err instanceof Error && err.message === "UNAUTHENTICATED") {
      redirect(ROUTES.signIn);
    }
    authorized = false;
  }

  if (!authorized) {
    return (
      <>
        <Header />
        <main className="flex flex-1 items-center justify-center bg-atheo-blush px-6 py-20 text-center">
          <div>
            <p className="eyebrow">Admin</p>
            <h1 className="mt-3 font-display text-2xl font-bold text-atheo-aubergine">Access denied.</h1>
            <p className="mt-2 text-sm text-atheo-aubergine-soft">
              This area is restricted to Atheo administrators.
            </p>
            <Link href={ROUTES.home} className="btn-secondary mt-6 inline-flex">
              Back to Atheo
            </Link>
          </div>
        </main>
      </>
    );
  }

  const db = getDb();
  const [brands, creators, recentAudit] = await Promise.all([
    db.select().from(brandProfiles).orderBy(desc(brandProfiles.createdAt)).limit(20),
    db.select().from(creatorProfiles).orderBy(desc(creatorProfiles.createdAt)).limit(20),
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(20),
  ]);

  return (
    <>
      <Header />
      <main className="bg-atheo-white px-6 py-12 md:px-10 md:py-16 lg:px-16">
        <div className="mx-auto max-w-5xl">
          <p className="eyebrow">Atheo Admin</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            Registered accounts.
          </h1>
          <p className="mt-2 text-sm text-atheo-aubergine-soft">
            Phase 1 foundation — read-only. Moderation, talent assignment and financial reporting arrive
            in later phases.
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <StatCard label="Brands" value={brands.length} />
            <StatCard label="Creators" value={creators.length} />
          </div>

          <Section title="Brands">
            {brands.length === 0 ? (
              <EmptyRow />
            ) : (
              <Table
                columns={["Company", "Industry", "Country", "Joined"]}
                rows={brands.map((b) => [
                  b.companyName,
                  b.industry ?? "—",
                  b.country ?? "—",
                  b.createdAt.toLocaleDateString(),
                ])}
              />
            )}
          </Section>

          <Section title="Creators">
            {creators.length === 0 ? (
              <EmptyRow />
            ) : (
              <Table
                columns={["Name", "Location", "Niches", "Joined"]}
                rows={creators.map((c) => [
                  c.displayName,
                  [c.city, c.country].filter(Boolean).join(", ") || "—",
                  c.niches.join(", ") || "—",
                  c.createdAt.toLocaleDateString(),
                ])}
              />
            )}
          </Section>

          <Section title="Recent audit log">
            {recentAudit.length === 0 ? (
              <EmptyRow />
            ) : (
              <Table
                columns={["Action", "Entity", "Actor", "When"]}
                rows={recentAudit.map((a) => [
                  a.action,
                  a.entityType,
                  a.actorUserId ?? "—",
                  a.createdAt.toLocaleString(),
                ])}
              />
            )}
          </Section>
        </div>
      </main>
    </>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-2xl border border-atheo-line bg-atheo-white p-5">
      <p className="font-display text-2xl font-bold text-atheo-aubergine">{value}</p>
      <p className="mt-1 text-xs font-medium text-atheo-aubergine-mute">{label}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-10">
      <p className="font-display text-sm font-semibold text-atheo-aubergine">{title}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function Table({ columns, rows }: { columns: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-atheo-line">
      <table className="w-full min-w-[480px] border-collapse text-sm">
        <thead>
          <tr className="bg-atheo-blush/40">
            {columns.map((c) => (
              <th key={c} className="px-4 py-3 text-left font-display text-xs font-semibold text-atheo-aubergine-mute">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-atheo-hairline">
              {row.map((cell, j) => (
                <td key={j} className="px-4 py-3 text-atheo-aubergine-soft">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function EmptyRow() {
  return (
    <p className="rounded-2xl border border-atheo-line bg-atheo-white px-5 py-6 text-center text-sm text-atheo-aubergine-mute">
      Nothing yet.
    </p>
  );
}
