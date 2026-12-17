"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X } from "lucide-react";
import { createProduct } from "@/app/staff/actions";
import type { products } from "@/db/schema";

type ProductRow = typeof products.$inferSelect;

const inputClass =
  "w-full rounded-xl border border-atheo-line bg-atheo-white px-3.5 py-2 text-sm text-atheo-aubergine placeholder:text-atheo-aubergine-mute focus:border-atheo-coral focus:outline-none";

export function ProductsManager({ products: rows }: { products: ProductRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [composing, setComposing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [unitPrice, setUnitPrice] = useState("");
  const [error, setError] = useState<string | null>(null);

  function reset() {
    setName("");
    setDescription("");
    setUnitPrice("");
  }

  function handleSubmit() {
    setError(null);
    const price = Number(unitPrice);
    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid price.");
      return;
    }
    startTransition(async () => {
      const result = await createProduct({ name, description, unitPrice: price });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      reset();
      setComposing(false);
      router.refresh();
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Product catalog</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            Products and services you bill for.
          </h1>
          <p className="mt-2 max-w-xl text-sm text-atheo-aubergine-soft">
            Add these first — invoices are built by picking line items from this list.
          </p>
        </div>
        {!composing && (
          <button type="button" onClick={() => setComposing(true)} className="btn-primary inline-flex !px-4 !py-2 text-sm">
            <Plus className="mr-1.5 h-4 w-4" />
            Add product
          </button>
        )}
      </div>

      {composing && (
        <div className="mt-6 rounded-2xl border border-atheo-line bg-atheo-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-semibold text-atheo-aubergine">New product</p>
            <button
              type="button"
              onClick={() => {
                setComposing(false);
                setError(null);
              }}
              aria-label="Close"
              className="text-atheo-aubergine-mute hover:text-atheo-coral"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field label="Name *">
              <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Unit price (£) *">
              <input type="number" min={0} step="0.01" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Description" full>
              <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className={inputClass} />
            </Field>
          </div>

          {error && <p className="mt-4 text-sm text-atheo-coral">{error}</p>}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || !name.trim() || !unitPrice.trim()}
            className="btn-primary mt-5 !px-4 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPending ? "Saving…" : "Save product"}
          </button>
        </div>
      )}

      <div className="mt-8 overflow-hidden rounded-2xl border border-atheo-line bg-atheo-white">
        {rows.length === 0 && !composing ? (
          <p className="px-5 py-8 text-center text-sm text-atheo-aubergine-mute">No products yet — add one to get started.</p>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="bg-atheo-blush/40">
                <th className="px-4 py-3 text-left font-display text-xs font-semibold text-atheo-aubergine-mute">Name</th>
                <th className="px-4 py-3 text-left font-display text-xs font-semibold text-atheo-aubergine-mute">Description</th>
                <th className="px-4 py-3 text-right font-display text-xs font-semibold text-atheo-aubergine-mute">Unit price</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-t border-atheo-hairline">
                  <td className="px-4 py-3 font-medium text-atheo-aubergine">{p.name}</td>
                  <td className="px-4 py-3 text-atheo-aubergine-soft">{p.description ?? "—"}</td>
                  <td className="px-4 py-3 text-right font-semibold text-atheo-aubergine">
                    £{Number(p.unitPrice).toLocaleString(undefined, { minimumFractionDigits: 2 })}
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

function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block text-left ${full ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-medium text-atheo-aubergine-mute">{label}</span>
      {children}
    </label>
  );
}
