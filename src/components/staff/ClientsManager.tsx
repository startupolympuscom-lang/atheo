"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, Mail, Phone, MapPin } from "lucide-react";
import { createClient } from "@/app/staff/actions";
import type { clients } from "@/db/schema";

type ClientRow = typeof clients.$inferSelect;

const inputClass =
  "w-full rounded-xl border border-atheo-line bg-atheo-white px-3.5 py-2 text-sm text-atheo-aubergine placeholder:text-atheo-aubergine-mute focus:border-atheo-coral focus:outline-none";

const emptyForm = {
  name: "",
  companyName: "",
  email: "",
  phone: "",
  addressLine1: "",
  addressLine2: "",
  city: "",
  postcode: "",
  country: "United Kingdom",
  vatNumber: "",
  notes: "",
};

export function ClientsManager({ clients: rows }: { clients: ClientRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [composing, setComposing] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function handleSubmit() {
    setError(null);
    startTransition(async () => {
      const result = await createClient(form);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setForm(emptyForm);
      setComposing(false);
      router.refresh();
    });
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="eyebrow">Client database</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-atheo-aubergine sm:text-3xl">
            Add a client before invoicing them.
          </h1>
        </div>
        {!composing && (
          <button type="button" onClick={() => setComposing(true)} className="btn-primary inline-flex !px-4 !py-2 text-sm">
            <Plus className="mr-1.5 h-4 w-4" />
            Add client
          </button>
        )}
      </div>

      {composing && (
        <div className="mt-6 rounded-2xl border border-atheo-line bg-atheo-white p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-semibold text-atheo-aubergine">New client</p>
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
            <Field label="Contact name *">
              <input value={form.name} onChange={(e) => set("name", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Company name">
              <input value={form.companyName} onChange={(e) => set("companyName", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Email">
              <input type="email" value={form.email} onChange={(e) => set("email", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Phone">
              <input value={form.phone} onChange={(e) => set("phone", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Address line 1">
              <input value={form.addressLine1} onChange={(e) => set("addressLine1", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Address line 2">
              <input value={form.addressLine2} onChange={(e) => set("addressLine2", e.target.value)} className={inputClass} />
            </Field>
            <Field label="City">
              <input value={form.city} onChange={(e) => set("city", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Postcode">
              <input value={form.postcode} onChange={(e) => set("postcode", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Country *">
              <input value={form.country} onChange={(e) => set("country", e.target.value)} className={inputClass} />
            </Field>
            <Field label="VAT number">
              <input value={form.vatNumber} onChange={(e) => set("vatNumber", e.target.value)} className={inputClass} />
            </Field>
            <Field label="Notes" full>
              <textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)} className={inputClass} />
            </Field>
          </div>

          {error && <p className="mt-4 text-sm text-atheo-coral">{error}</p>}

          <button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || !form.name.trim() || !form.country.trim()}
            className="btn-primary mt-5 !px-4 !py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPending ? "Saving…" : "Save client"}
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.length === 0 && !composing ? (
          <p className="col-span-full rounded-2xl border border-atheo-line bg-atheo-white px-5 py-8 text-center text-sm text-atheo-aubergine-mute">
            No clients yet — add one to get started.
          </p>
        ) : (
          rows.map((c) => (
            <div key={c.id} className="rounded-2xl border border-atheo-line bg-atheo-white p-5">
              <p className="font-display text-base font-semibold text-atheo-aubergine">{c.name}</p>
              {c.companyName && <p className="text-xs font-medium uppercase tracking-wide text-atheo-coral">{c.companyName}</p>}
              <div className="mt-3 flex flex-col gap-1.5 text-xs text-atheo-aubergine-soft">
                {c.email && (
                  <span className="flex items-center gap-1.5">
                    <Mail className="h-3 w-3 shrink-0" />
                    {c.email}
                  </span>
                )}
                {c.phone && (
                  <span className="flex items-center gap-1.5">
                    <Phone className="h-3 w-3 shrink-0" />
                    {c.phone}
                  </span>
                )}
                {(c.city || c.country) && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="h-3 w-3 shrink-0" />
                    {[c.city, c.country].filter(Boolean).join(", ")}
                  </span>
                )}
              </div>
            </div>
          ))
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
