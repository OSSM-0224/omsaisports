import type { Metadata } from "next";
import RegularCustomersAdmin from "@/features/admin/RegularCustomersAdmin";

export const metadata: Metadata = {
  title: "Regular Customers | OM SAI SPORTS Admin",
  robots: { index: false, follow: false },
};

export default function RegularCustomersPage() {
  return <RegularCustomersAdmin />;
}
