import type { Metadata } from "next";
import "../../features/admin/Admin.module.scss";
import "../../features/admin/AdminLogin.module.scss";

export const metadata: Metadata = {
  title: {
    default: "Admin",
    template: "%s | OM SAI SPORTS Admin",
  },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
