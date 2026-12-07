import type { Metadata } from "next";
import "./admin-bento.css";
import "./admin-login.css";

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
