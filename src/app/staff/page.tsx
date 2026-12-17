import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { Users, Package, FileText, PoundSterling, ArrowRight, Plus } from "lucide-react";
import { getDb } from "@/db/client";
import { clients, products, invoices } from "@/db/schema";

export const metadata = { title: "Staff Space — Atheo" };
// DB-backed with no auth gate (yet) to mark it dynamic — never statically
// cache this, or a build without DATABASE_URL would try to query at build
// time (see src/db/client.ts and the same pattern on /admin).
export const dynamic = "force-dynamic";

export default async function StaffDashboard() {
  const db = getDb();
  const [[clientCount], [productCount], [invoiceCount], recentInvoices, [{ totalInvoiced }]] = await Promise.all([
    db.select({ count: sql<number>`count(*)::int` }).from(clients),
    db.select({ count: sql<number>`count(*)::int` }).from(products),
    db.select({ count: sql<number>`count(*)::int` }).from(invoices),
    db
      .select({
        id: invoices.id,
        referenceNumber: invoices.referenceNumber,
        total: invoices.total,
        createdAt: invoices.createdAt,
        clientName: clients.name,
      })
      .from(invoices)
      .innerJoin(clients, eq(invoices.clientId, clients.id))
      .orderBy(desc(invoices.createdAt))
      .limit(5),
    db.select({ totalInvoiced: sql<string>`coalesce(sum(${invoices.total}), 0)` }).from(invoices),
  ]);

  const stats = [
    { label: "Clients", value: String(clientCount.count), icon: Users, href: "/staff/clients" },
    { label: "Products", value: String(productCount.count), icon: Package, href: "/staff/products" },
    { label: "Invoices", value: String(invoiceCount.count), icon: FileText, href: "/staff/invoices" },
    { label: "Total invoiced", value: `£${Number(totalInvoiced).toLocaleString(undefined, { minimumFractionDigits: 2 })}`, icon: PoundSterling, href: "/staff/invoices" },
  ];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Staff Space</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            Clients, products, and invoicing.
          </h1>
        </div>
        <Link href="/staff/invoices/new" className="btn-primary inline-flex !px-4 !py-2 text-sm">
          <Plus className="mr-1.5 h-4 w-4" />
          New invoice
        </Link>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="rounded-2xl border border-atheo-line bg-atheo-white p-5 transition-colors hover:border-atheo-coral"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-atheo-blush text-atheo-coral">
              <stat.icon className="h-[18px] w-[18px]" />
            </span>
            <p className="mt-4 font-display text-2xl font-bold text-atheo-aubergine">{stat.value}</p>
            <p className="mt-1 text-xs font-medium text-atheo-aubergine-mute">{stat.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-semibold text-atheo-aubergine">Recent invoices</p>
          <Link href="/staff/invoices" className="inline-flex items-center gap-1 text-xs font-medium text-atheo-coral hover:text-atheo-aubergine">
            View all <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-atheo-line bg-atheo-white">
          {recentInvoices.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-atheo-aubergine-mute">
              No invoices yet — add a client and a product first, then create one.
            </p>
          ) : (
            <ul>
              {recentInvoices.map((inv) => (
                <li key={inv.id} className="flex items-center justify-between border-b border-atheo-hairline px-5 py-4 last:border-0">
                  <Link href={`/staff/invoices/${inv.id}`} className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-atheo-aubergine">{inv.referenceNumber ?? "Draft"}</p>
                    <p className="mt-0.5 text-xs text-atheo-aubergine-soft">{inv.clientName}</p>
                  </Link>
                  <span className="shrink-0 font-display text-sm font-semibold text-atheo-aubergine">
                    £{Number(inv.total).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        <QuickLink href="/staff/clients" icon={Users} label="Clients" description="Add and manage the client database." />
        <QuickLink href="/staff/products" icon={Package} label="Products" description="Keep the catalog of billable products and services." />
        <QuickLink href="/staff/invoices/new" icon={FileText} label="New invoice" description="Pick a client, add line items, and generate a reference number." />
      </div>
    </div>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
  description,
}: {
  href: string;
  icon: typeof Users;
  label: string;
  description: string;
}) {
  return (
    <Link href={href} className="group rounded-2xl border border-atheo-line bg-atheo-white p-5 transition-colors hover:border-atheo-coral">
      <div className="flex items-center justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-atheo-blush text-atheo-coral">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <ArrowRight className="h-4 w-4 text-atheo-aubergine-mute transition-transform group-hover:translate-x-1 group-hover:text-atheo-coral" />
      </div>
      <p className="mt-3 font-display text-sm font-semibold text-atheo-aubergine">{label}</p>
      <p className="mt-1 text-xs text-atheo-aubergine-soft">{description}</p>
    </Link>
  );
}
