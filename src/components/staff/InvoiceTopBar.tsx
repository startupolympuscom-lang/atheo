"use client";

import Link from "next/link";
import { ArrowLeft, Printer } from "lucide-react";

export function InvoiceTopBar() {
  return (
    <div className="print:hidden sticky top-0 z-10 flex items-center justify-between border-b border-atheo-line bg-atheo-white/90 px-4 py-3 backdrop-blur sm:px-8">
      <Link href="/staff/invoices" className="inline-flex items-center gap-1.5 text-sm font-medium text-atheo-aubergine-mute hover:text-atheo-coral">
        <ArrowLeft className="h-4 w-4" />
        Back to invoices
      </Link>
      <button type="button" onClick={() => window.print()} className="btn-primary inline-flex !px-4 !py-2 text-sm">
        <Printer className="mr-1.5 h-4 w-4" />
        Print / Save as PDF
      </button>
    </div>
  );
}
