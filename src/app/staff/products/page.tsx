import { desc } from "drizzle-orm";
import { getDb } from "@/db/client";
import { products } from "@/db/schema";
import { ProductsManager } from "@/components/staff/ProductsManager";

export const metadata = { title: "Products — Staff Space — Atheo" };
export const dynamic = "force-dynamic";

export default async function StaffProductsPage() {
  const db = getDb();
  const rows = await db.select().from(products).orderBy(desc(products.createdAt));
  return <ProductsManager products={rows} />;
}
