import { desc } from "drizzle-orm";
import { getDb } from "@/db/client";
import { clients } from "@/db/schema";
import { ClientsManager } from "@/components/staff/ClientsManager";

export const metadata = { title: "Clients — Staff Space — Atheo" };
export const dynamic = "force-dynamic";

export default async function StaffClientsPage() {
  const db = getDb();
  const rows = await db.select().from(clients).orderBy(desc(clients.createdAt));
  return <ClientsManager clients={rows} />;
}
