"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { supabase } from "@/lib/supabase";
import ThemeToggle from "@/components/theme/ThemeToggle";
import AdminNav from "@/features/admin/AdminNav";

export async function adminLogout() {
  await fetch("/api/admin/session", { method: "DELETE" }).catch(() => {});
  await supabase?.auth.signOut();
  window.location.href = "/admin/jersey-upload";
}

type AdminShellProps = {
  subtitle: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

/**
 * Shared chrome for every admin screen: topbar, theme toggle, nav and page frame.
 * Keeps the admin panel visually consistent across Designs, Customers, Orders,
 * Balance and Invoices.
 */
export default function AdminShell({ subtitle, actions, children, className = "" }: AdminShellProps) {
  return (
    <main className={`admin-shell${className ? ` ${className}` : ""}`}>
      <div className="admin-shell-inner">
        <header className="admin-topbar">
          <Link className="admin-brandmark" href="/" aria-label="OM SAI SPORTS home">
            <img src="/brand/oss-shield-sm.webp" alt="" width={96} height={120} />
            <span className="admin-brandmark-meta">
              <span className="admin-brandmark-name">OM SAI SPORTS</span>
              <span className="admin-brandmark-sub">{subtitle}</span>
            </span>
          </Link>
          <div className="admin-topbar-actions">
            {actions}
            <ThemeToggle />
            <Link className="admin-btn admin-btn-ghost" href="/">
              Website
            </Link>
            <button className="admin-btn admin-btn-ghost" type="button" onClick={() => void adminLogout()}>
              <LogOut size={16} /> Logout
            </button>
          </div>
        </header>

        <AdminNav />
        {children}
      </div>
    </main>
  );
}
