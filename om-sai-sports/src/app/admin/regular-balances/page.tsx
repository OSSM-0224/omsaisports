import type { Metadata } from "next";
import RegularBalancesAdmin from "@/features/admin/RegularBalancesAdmin";

export const metadata: Metadata = {
  title: "Customer Balance | OM SAI SPORTS Admin",
  robots: { index: false, follow: false },
};

export default function RegularBalancesPage() {
  return <RegularBalancesAdmin />;
}
