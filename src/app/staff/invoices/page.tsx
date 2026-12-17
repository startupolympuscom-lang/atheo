import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Plus } from "lucide-react";
import { getDb } from "@/db/client";
import { invoices, clients } from "@/db/schema";

export const metadata = { title: "Invoices — Staff Space — Atheo" };
export const dynamic = "force-dynamic";

export default async function StaffInvoicesPage() {
  const db = getDb();
  const rows = await db
    .select({
      id: invoices.id,
      referenceNumber: invoices.referenceNumber,
      total: invoices.total,
      issueDate: invoices.issueDate,
      dueDate: invoices.dueDate,
      clientName: clients.name,
    })
    .from(invoices)
    .innerJoin(clients, eq(invoices.clientId, clients.id))
    .orderBy(desc(invoices.createdAt));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Invoices</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            Every invoice issued.
          </h1>
        </div>
        <Link href="/staff/invoices/new" className="btn-primary inline-flex !px-4 !py-2 text-sm">
          <Plus className="mr-1.5 h-4 w-4" />
          New invoice
        </Link>
      </div>

      <div className="mt-8 overflow-hidden rounded-2xl border border-atheo-line bg-atheo-white">
        {rows.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-atheo-aubergine-mute">
            No invoices yet — create one once you have a client and a product.
          </p>
        ) : (
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="bg-atheo-blush/40">
                <th className="px-4 py-3 text-left font-display text-xs font-semibold text-atheo-aubergine-mute">Reference</th>
                <th className="px-4 py-3 text-left font-display text-xs font-semibold text-atheo-aubergine-mute">Client</th>
                <th className="px-4 py-3 text-left font-display text-xs font-semibold text-atheo-aubergine-mute">Issued</th>
                <th className="px-4 py-3 text-left font-display text-xs font-semibold text-atheo-aubergine-mute">Due</th>
                <th className="px-4 py-3 text-right font-display text-xs font-semibold text-atheo-aubergine-mute">Total</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((inv) => (
                <tr key={inv.id} className="border-t border-atheo-hairline transition-colors hover:bg-atheo-blush/20">
                  <td className="px-4 py-3">
                    <Link href={`/staff/invoices/${inv.id}`} className="font-medium text-atheo-coral hover:text-atheo-aubergine">
                      {inv.referenceNumber ?? "Draft"}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-atheo-aubergine-soft">{inv.clientName}</td>
                  <td className="px-4 py-3 text-atheo-aubergine-soft">{inv.issueDate.toLocaleDateString()}</td>
                  <td className="px-4 py-3 text-atheo-aubergine-soft">{inv.dueDate ? inv.dueDate.toLocaleDateString() : "—"}</td>
                  <td className="px-4 py-3 text-right font-semibold text-atheo-aubergine">
                    £{Number(inv.total).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
