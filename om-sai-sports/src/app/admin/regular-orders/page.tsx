import type { Metadata } from "next";
import RegularOrdersAdmin from "@/features/admin/RegularOrdersAdmin";

export const metadata: Metadata = {
  title: "Regular Orders | OM SAI SPORTS Admin",
  robots: { index: false, follow: false },
};

export default function RegularOrdersPage() {
  return <RegularOrdersAdmin />;
}
