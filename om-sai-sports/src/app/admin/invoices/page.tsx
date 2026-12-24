import type { Metadata } from "next";
import InvoicesAdmin from "@/features/admin/invoices/InvoicesAdmin";

export const metadata: Metadata = {
  title: "Invoices | OM SAI SPORTS Admin",
  robots: { index: false, follow: false },
};

export default function InvoicesPage() {
  return <InvoicesAdmin />;
}
