import type { Metadata } from "next";
import CustomerPortal from "@/features/regular/CustomerPortal";
import "@/features/regular/regular-portal.scss";

export const metadata: Metadata = {
  title: "Place Order | OM SAI SPORTS",
  robots: { index: false, follow: false },
};

export default async function OrderPortalPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <CustomerPortal token={token} />;
}
