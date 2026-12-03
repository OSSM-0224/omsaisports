import type { Metadata } from "next";
import Admin from "@/features/admin/Admin";

export const metadata: Metadata = {
  title: "Admin",
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return <Admin />;
}
