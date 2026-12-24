"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, ReceiptText, Shirt, Users, Wallet } from "lucide-react";

const items = [
  { href: "/admin/jersey-upload", label: "Designs", icon: Shirt },
  { href: "/admin/regular-customers", label: "Customers", icon: Users },
  { href: "/admin/regular-orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/regular-balances", label: "Balance", icon: Wallet },
  { href: "/admin/invoices", label: "Invoices", icon: ReceiptText },
];

export default function AdminNav() {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin sections">
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href || pathname.startsWith(item.href + "/");
        return (
          <Link key={item.href} href={item.href} className={`admin-nav-link ${active ? "is-active" : ""}`}>
            <Icon size={16} />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
