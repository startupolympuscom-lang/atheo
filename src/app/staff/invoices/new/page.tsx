import Link from "next/link";
import { asc } from "drizzle-orm";
import { getDb } from "@/db/client";
import { clients, products } from "@/db/schema";
import { NewInvoiceForm } from "@/components/staff/NewInvoiceForm";

export const metadata = { title: "New invoice — Staff Space — Atheo" };
export const dynamic = "force-dynamic";

export default async function NewInvoicePage() {
  const db = getDb();
  const [clientRows, productRows] = await Promise.all([
    db.select().from(clients).orderBy(asc(clients.name)),
    db.select().from(products).orderBy(asc(products.name)),
  ]);

  if (clientRows.length === 0) {
    return (
      <EmptyState
        title="Add a client first."
        description="Invoices are issued to a client in the database — add one before creating an invoice."
        href="/staff/clients"
        cta="Add a client"
      />
    );
  }

  if (productRows.length === 0) {
    return (
      <EmptyState
        title="Add a product first."
        description="Invoice line items are picked from the product catalog — add at least one product or service."
        href="/staff/products"
        cta="Add a product"
      />
    );
  }

  return <NewInvoiceForm clients={clientRows} products={productRows} />;
}

function EmptyState({ title, description, href, cta }: { title: string; description: string; href: string; cta: string }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <p className="eyebrow">New invoice</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine">{title}</h1>
      <p className="mt-2 text-sm text-atheo-aubergine-soft">{description}</p>
      <Link href={href} className="btn-primary mt-6 inline-flex">
        {cta}
      </Link>
    </div>
  );
}
