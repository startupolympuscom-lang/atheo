import { AtheoLogo } from "@/components/brand/AtheoLogo";
import { ATHEO_COMPANY, STAMP_ASSET_PATHS, SIGNATURE_ASSET_PATH } from "@/lib/staff/company";
import type { clients, invoices, invoiceItems } from "@/db/schema";

type InvoiceRow = typeof invoices.$inferSelect;
type ClientRow = typeof clients.$inferSelect;
type InvoiceItemRow = typeof invoiceItems.$inferSelect;

function money(value: string | number): string {
  return `£${Number(value).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });
}

export function InvoiceDocument({
  invoice,
  client,
  items,
  hasSignature,
  hasStamp,
}: {
  invoice: InvoiceRow;
  client: ClientRow;
  items: InvoiceItemRow[];
  hasSignature: boolean;
  hasStamp: boolean;
}) {
  const clientAddressLines = [client.addressLine1, client.addressLine2, [client.city, client.postcode].filter(Boolean).join(" "), client.country].filter(
    (line): line is string => Boolean(line && line.trim()),
  );

  return (
    <div className="mx-auto max-w-3xl bg-white px-6 py-10 sm:px-12 sm:py-14 print:max-w-none print:px-10 print:py-8">
      <div className="flex flex-wrap items-start justify-between gap-6">
        <div>
          <AtheoLogo size={34} asLink={false} />
          <div className="mt-4 text-xs leading-relaxed text-atheo-aubergine-mute">
            <p className="font-display text-sm font-semibold text-atheo-aubergine">{ATHEO_COMPANY.name}</p>
            <p>Company number: {ATHEO_COMPANY.companyNumber}</p>
            <p>SIC: {ATHEO_COMPANY.sic}</p>
            {ATHEO_COMPANY.addressLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        </div>
        <div className="text-right">
          <h1 className="font-display text-3xl font-bold tracking-tight text-atheo-aubergine">Invoice</h1>
          <p className="mt-3 text-sm text-atheo-aubergine-soft">
            Reference: <span className="font-semibold text-atheo-aubergine">{invoice.referenceNumber ?? "—"}</span>
          </p>
          <p className="text-sm text-atheo-aubergine-soft">Issue date: {formatDate(invoice.issueDate)}</p>
          {invoice.dueDate && <p className="text-sm text-atheo-aubergine-soft">Due date: {formatDate(invoice.dueDate)}</p>}
        </div>
      </div>

      <div className="mt-10">
        <p className="text-xs font-semibold uppercase tracking-wide text-atheo-coral">Bill to</p>
        <p className="mt-2 font-display text-base font-semibold text-atheo-aubergine">{client.name}</p>
        {client.companyName && <p className="text-sm text-atheo-aubergine-soft">{client.companyName}</p>}
        {clientAddressLines.map((line) => (
          <p key={line} className="text-sm text-atheo-aubergine-soft">
            {line}
          </p>
        ))}
        {client.email && <p className="text-sm text-atheo-aubergine-soft">{client.email}</p>}
        {client.vatNumber && <p className="text-sm text-atheo-aubergine-soft">VAT: {client.vatNumber}</p>}
      </div>

      <table className="mt-10 w-full border-collapse text-sm">
        <thead>
          <tr className="border-b-2 border-atheo-aubergine">
            <th className="py-2 text-left font-display text-xs font-semibold uppercase tracking-wide text-atheo-aubergine">Description</th>
            <th className="py-2 text-right font-display text-xs font-semibold uppercase tracking-wide text-atheo-aubergine">Qty</th>
            <th className="py-2 text-right font-display text-xs font-semibold uppercase tracking-wide text-atheo-aubergine">Unit price</th>
            <th className="py-2 text-right font-display text-xs font-semibold uppercase tracking-wide text-atheo-aubergine">Amount</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-b border-atheo-hairline">
              <td className="py-3 pr-4 text-atheo-aubergine-soft">{item.description}</td>
              <td className="py-3 text-right text-atheo-aubergine-soft">{Number(item.quantity)}</td>
              <td className="py-3 text-right text-atheo-aubergine-soft">{money(item.unitPrice)}</td>
              <td className="py-3 text-right font-medium text-atheo-aubergine">{money(item.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 flex justify-end">
        <div className="w-60 text-sm">
          <div className="flex justify-between py-1 text-atheo-aubergine-soft">
            <span>Subtotal</span>
            <span>{money(invoice.subtotal)}</span>
          </div>
          {Number(invoice.taxRate) > 0 && (
            <div className="flex justify-between py-1 text-atheo-aubergine-soft">
              <span>Tax ({Number(invoice.taxRate)}%)</span>
              <span>{money(invoice.taxAmount)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-atheo-aubergine py-2 font-display text-base font-bold text-atheo-aubergine">
            <span>Total</span>
            <span>{money(invoice.total)}</span>
          </div>
        </div>
      </div>

      {invoice.notes && (
        <div className="mt-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-atheo-aubergine-mute">Notes</p>
          <p className="mt-1 text-sm text-atheo-aubergine-soft">{invoice.notes}</p>
        </div>
      )}

      <div className="mt-16 flex flex-wrap items-end justify-between gap-6">
        <p className="text-xs text-atheo-aubergine-mute">
          {ATHEO_COMPANY.name} · Company number {ATHEO_COMPANY.companyNumber}
        </p>
        <div className="flex items-end gap-8">
          {hasSignature && (
            <div className="text-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={SIGNATURE_ASSET_PATH} alt="Authorized signature" className="h-14 object-contain" />
              <p className="mt-1 border-t border-atheo-line pt-1 text-[11px] text-atheo-aubergine-mute">Authorized signature</p>
            </div>
          )}
          {invoice.stampVariant !== "none" && hasStamp && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={STAMP_ASSET_PATHS[invoice.stampVariant]} alt="Company stamp" className="h-20 w-20 object-contain" />
          )}
        </div>
      </div>
    </div>
  );
}
