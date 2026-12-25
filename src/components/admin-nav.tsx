"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  ["/admin", "Watches"], ["/admin/carts", "Carts"], ["/admin/interest", "Interest"],
  ["/admin/collections", "Collections"], ["/admin/offers", "Offers"], ["/admin/shop", "Shop"],
];

export function AdminNav() {
  const path = usePathname();
  const active = TABS.findLast(([href]) => href !== "/admin" && path.startsWith(href))?.[0] ?? "/admin";
  return (
    <nav className="admin-nav" aria-label="Manage">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} aria-current={href === active ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
