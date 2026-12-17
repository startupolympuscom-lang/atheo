import type { Metadata } from "next";
import { StaffShell } from "@/components/staff/StaffShell";

export const metadata: Metadata = {
  title: "Staff Space — Atheo",
  description: "Internal tools for Atheo managers: clients, a product catalog, and invoicing.",
};

export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return <StaffShell>{children}</StaffShell>;
}
