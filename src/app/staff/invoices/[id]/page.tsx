import { existsSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { invoices, clients, invoiceItems } from "@/db/schema";
import { InvoiceTopBar } from "@/components/staff/InvoiceTopBar";
import { InvoiceDocument } from "@/components/staff/InvoiceDocument";

export const metadata = { title: "Invoice — Atheo" };
export const dynamic = "force-dynamic";

function publicAssetExists(relativePath: string): boolean {
  return existsSync(path.join(process.cwd(), "public", relativePath));
}

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = getDb();

  const [invoice] = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
  if (!invoice) notFound();

  const [client] = await db.select().from(clients).where(eq(clients.id, invoice.clientId)).limit(1);
  if (!client) notFound();

  const items = await db
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoice.id))
    .orderBy(asc(invoiceItems.sortOrder));

  const hasSignature = publicAssetExists("brand/signature.png");
  const hasStamp = invoice.stampVariant !== "none" && publicAssetExists(`brand/stamp-${invoice.stampVariant === "stamp_1" ? "1" : "2"}.png`);

  return (
    <div className="min-h-screen bg-atheo-blush/20 print:bg-white">
      <InvoiceTopBar />
      <div className="py-8 print:py-0">
        <InvoiceDocument invoice={invoice} client={client} items={items} hasSignature={hasSignature} hasStamp={hasStamp} />
      </div>
    </div>
  );
}
