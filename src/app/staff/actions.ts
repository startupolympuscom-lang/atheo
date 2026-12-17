"use server";

import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { clients, products, invoices, invoiceItems } from "@/db/schema";
import { logAudit } from "@/db/audit";
import { requireServerSession } from "@/lib/auth-server";
import {
  createClientSchema,
  createProductSchema,
  createInvoiceSchema,
  type CreateClientInput,
  type CreateProductInput,
  type CreateInvoiceInput,
} from "@/lib/validation/staff";

type ActionResult = { ok: true } | { ok: false; error: string };

// Best-effort — Staff Space has no auth gate yet (see README), so a session
// may not exist. Falls back to a null actor rather than blocking the action.
async function currentUserId(): Promise<string | null> {
  try {
    const session = await requireServerSession();
    return session.user.id;
  } catch {
    return null;
  }
}

export async function createClient(input: CreateClientInput): Promise<ActionResult> {
  const parsed = createClientSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { name, companyName, email, phone, addressLine1, addressLine2, city, postcode, country, vatNumber, notes } =
    parsed.data;

  const db = getDb();
  const [row] = await db
    .insert(clients)
    .values({
      name,
      companyName: companyName || null,
      email: email || null,
      phone: phone || null,
      addressLine1: addressLine1 || null,
      addressLine2: addressLine2 || null,
      city: city || null,
      postcode: postcode || null,
      country,
      vatNumber: vatNumber || null,
      notes: notes || null,
    })
    .returning({ id: clients.id });

  const actorUserId = await currentUserId();
  await logAudit({ actorUserId, action: "staff_client.created", entityType: "client", entityId: row.id });

  return { ok: true };
}

export async function createProduct(input: CreateProductInput): Promise<ActionResult> {
  const parsed = createProductSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { name, description, unitPrice } = parsed.data;

  const db = getDb();
  const [row] = await db
    .insert(products)
    .values({ name, description: description || null, unitPrice: unitPrice.toFixed(2) })
    .returning({ id: products.id });

  const actorUserId = await currentUserId();
  await logAudit({ actorUserId, action: "staff_product.created", entityType: "product", entityId: row.id });

  return { ok: true };
}

export async function createInvoice(
  input: CreateInvoiceInput,
): Promise<ActionResult & { invoiceId?: string }> {
  const parsed = createInvoiceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const { clientId, items, dueDate, taxRate, notes, stampVariant } = parsed.data;

  const db = getDb();
  const [client] = await db.select({ id: clients.id }).from(clients).where(eq(clients.id, clientId)).limit(1);
  if (!client) return { ok: false, error: "Client not found." };

  const productIds = [...new Set(items.map((i) => i.productId))];
  const rows = await db.select({ id: products.id }).from(products);
  const validProductIds = new Set(rows.map((r) => r.id));
  if (productIds.some((id) => !validProductIds.has(id))) {
    return { ok: false, error: "One of the selected products no longer exists." };
  }

  const subtotal = Math.round(items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0) * 100) / 100;
  const taxAmount = Math.round(subtotal * (taxRate / 100) * 100) / 100;
  const total = Math.round((subtotal + taxAmount) * 100) / 100;
  const issueDate = new Date();

  const [invoice] = await db
    .insert(invoices)
    .values({
      clientId,
      issueDate,
      dueDate: dueDate ? new Date(dueDate) : null,
      subtotal: subtotal.toFixed(2),
      taxRate: taxRate.toFixed(2),
      taxAmount: taxAmount.toFixed(2),
      total: total.toFixed(2),
      notes: notes || null,
      stampVariant,
    })
    .returning({ id: invoices.id, sequenceNumber: invoices.sequenceNumber });

  // The reference number depends on the auto-incrementing sequence number,
  // which is only known once the row exists — hence the follow-up update
  // rather than a single insert (see schema.ts's comment on this column).
  const referenceNumber = `ATH-${issueDate.getFullYear()}-${String(invoice.sequenceNumber).padStart(5, "0")}`;
  await db.update(invoices).set({ referenceNumber }).where(eq(invoices.id, invoice.id));

  await db.insert(invoiceItems).values(
    items.map((item, i) => ({
      invoiceId: invoice.id,
      productId: item.productId,
      description: item.description,
      quantity: item.quantity.toFixed(2),
      unitPrice: item.unitPrice.toFixed(2),
      lineTotal: (Math.round(item.quantity * item.unitPrice * 100) / 100).toFixed(2),
      sortOrder: i,
    })),
  );

  const actorUserId = await currentUserId();
  await logAudit({
    actorUserId,
    action: "staff_invoice.created",
    entityType: "invoice",
    entityId: invoice.id,
    metadata: { referenceNumber, total: total.toFixed(2) },
  });

  return { ok: true, invoiceId: invoice.id };
}
