"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { createInvoice } from "@/app/staff/actions";
import { INVOICE_STAMP_VARIANTS } from "@/lib/validation/staff";
import type { clients, products } from "@/db/schema";

type ClientRow = typeof clients.$inferSelect;
type ProductRow = typeof products.$inferSelect;
type StampVariant = (typeof INVOICE_STAMP_VARIANTS)[number];
const STAMP_LABELS: Record<StampVariant, string> = { stamp_1: "Stamp 1", stamp_2: "Stamp 2", none: "No stamp" };

interface LineItem {
  productId: string;
  description: string;
  quantity: string;
  unitPrice: string;
}

const inputClass =
  "w-full rounded-xl border border-atheo-line bg-atheo-white px-3.5 py-2 text-sm text-atheo-aubergine placeholder:text-atheo-aubergine-mute focus:border-atheo-coral focus:outline-none";

function lineItemFor(product: ProductRow): LineItem {
  return {
    productId: product.id,
    description: product.description ?? product.name,
    quantity: "1",
    unitPrice: product.unitPrice,
  };
}

export function NewInvoiceForm({ clients: clientRows, products: productRows }: { clients: ClientRow[]; products: ProductRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [clientId, setClientId] = useState(clientRows[0].id);
  const [items, setItems] = useState<LineItem[]>([lineItemFor(productRows[0])]);
  const [taxRate, setTaxRate] = useState("0");
  const [dueDate, setDueDate] = useState("");
  const [notes, setNotes] = useState("");
  const [stampVariant, setStampVariant] = useState<StampVariant>("stamp_1");
  const [error, setError] = useState<string | null>(null);

  function updateItem(index: number, patch: Partial<LineItem>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addItem() {
    setItems((prev) => [...prev, lineItemFor(productRows[0])]);
  }

  function removeItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function selectProduct(index: number, productId: string) {
    const product = productRows.find((p) => p.id === productId);
    if (!product) return;
    updateItem(index, lineItemFor(product));
  }

  const parsedItems = items.map((item) => ({
    ...item,
    quantityNum: Number(item.quantity) || 0,
    unitPriceNum: Number(item.unitPrice) || 0,
  }));
  const subtotal = parsedItems.reduce((sum, item) => sum + item.quantityNum * item.unitPriceNum, 0);
  const taxRateNum = Number(taxRate) || 0;
  const taxAmount = subtotal * (taxRateNum / 100);
  const total = subtotal + taxAmount;

  function handleSubmit() {
    setError(null);
    startTransition(async () => {
      const result = await createInvoice({
        clientId,
        items: parsedItems.map((item) => ({
          productId: item.productId,
          description: item.description,
          quantity: item.quantityNum,
          unitPrice: item.unitPriceNum,
        })),
        dueDate,
        taxRate: taxRateNum,
        notes,
        stampVariant,
      });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      router.push(`/staff/invoices/${result.invoiceId}`);
    });
  }

  return (
    <div className="max-w-3xl">
      <p className="eyebrow">New invoice</p>
      <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
        Choose a client, then add line items.
      </h1>

      <div className="mt-8 rounded-2xl border border-atheo-line bg-atheo-white p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Client *">
            <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputClass}>
              {clientRows.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.companyName ? ` — ${c.companyName}` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Due date">
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
          </Field>
        </div>

        <div className="mt-6 border-t border-atheo-hairline pt-6">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-semibold text-atheo-aubergine">Line items</p>
            <button type="button" onClick={addItem} className="inline-flex items-center gap-1.5 text-sm font-medium text-atheo-coral hover:text-atheo-aubergine">
              <Plus className="h-4 w-4" />
              Add item
            </button>
          </div>

          <div className="mt-4 flex flex-col gap-3">
            {items.map((item, i) => (
              <div key={i} className="rounded-xl border border-atheo-line bg-atheo-blush/20 p-4">
                <div className="flex items-start gap-3">
                  <div className="grid flex-1 gap-3 sm:grid-cols-[2fr_1fr_1fr]">
                    <Field label="Product">
                      <select value={item.productId} onChange={(e) => selectProduct(i, e.target.value)} className={inputClass}>
                        {productRows.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Quantity">
                      <input
                        type="number"
                        min={0.01}
                        step="0.01"
                        value={item.quantity}
                        onChange={(e) => updateItem(i, { quantity: e.target.value })}
                        className={inputClass}
                      />
                    </Field>
                    <Field label="Unit price (£)">
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(i, { unitPrice: e.target.value })}
                        className={inputClass}
                      />
                    </Field>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeItem(i)}
                    disabled={items.length === 1}
                    aria-label="Remove item"
                    className="mt-6 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-atheo-aubergine-mute transition-colors hover:bg-atheo-blush hover:text-atheo-coral disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <Field label="Description" full>
                  <input
                    value={item.description}
                    onChange={(e) => updateItem(i, { description: e.target.value })}
                    className={`${inputClass} mt-3`}
                  />
                </Field>
                <p className="mt-2 text-right text-xs font-medium text-atheo-aubergine-mute">
                  Line total: £{(parsedItemsLineTotal(item)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 border-t border-atheo-hairline pt-6 sm:grid-cols-2">
          <Field label="Tax rate (%)">
            <input type="number" min={0} max={100} step="0.01" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Stamp">
            <div className="flex gap-4 pt-1.5">
              {INVOICE_STAMP_VARIANTS.map((variant) => (
                <label key={variant} className="flex items-center gap-1.5 text-sm text-atheo-aubergine">
                  <input
                    type="radio"
                    name="stampVariant"
                    checked={stampVariant === variant}
                    onChange={() => setStampVariant(variant)}
                    className="accent-[color:var(--atheo-coral)]"
                  />
                  {STAMP_LABELS[variant]}
                </label>
              ))}
            </div>
          </Field>
          <Field label="Notes" full>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className={inputClass} />
          </Field>
        </div>

        <div className="mt-6 flex flex-col items-end gap-1 border-t border-atheo-hairline pt-6 text-sm">
          <p className="text-atheo-aubergine-soft">Subtotal: £{subtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <p className="text-atheo-aubergine-soft">Tax ({taxRateNum}%): £{taxAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <p className="font-display text-lg font-bold text-atheo-aubergine">Total: £{total.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
        </div>

        {error && <p className="mt-4 text-sm text-atheo-coral">{error}</p>}

        <button
          type="button"
          onClick={handleSubmit}
          disabled={isPending || subtotal <= 0}
          className="btn-primary mt-6 !px-5 !py-2.5 text-sm disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? "Creating…" : "Create invoice"}
        </button>
      </div>
    </div>
  );
}

function parsedItemsLineTotal(item: LineItem): number {
  return (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
}

function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-left ${full ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-medium text-atheo-aubergine-mute">{label}</span>
      {children}
    </label>
  );
}
