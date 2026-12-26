"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartIcon, HomeIcon, InboxIcon, MoreIcon, PlusIcon, SaleIcon, ShopIcon, StackIcon, TagIcon, WatchIcon } from "./icons";

export const SECTIONS = [
  ["/admin", "Home", HomeIcon], ["/admin/watches", "Watches", WatchIcon], ["/admin/carts", "Enquiries", InboxIcon],
  ["/admin/sales", "Sales", SaleIcon], ["/admin/offers", "Offers", TagIcon], ["/admin/collections", "Collections", StackIcon],
  ["/admin/interest", "What people want", ChartIcon], ["/admin/shop", "Shop details", ShopIcon],
] as const;

function useSection() {
  const path = usePathname();
  return path === "/admin" ? path : SECTIONS.findLast(([href]) => href !== "/admin" && path.startsWith(href))?.[0] ?? path;
}

const Badge = ({ n }: { n: number }) => n > 0 && <b className="badge">{n > 99 ? "99+" : n}<span className="sr-only"> new</span></b>;

/** The list at the side of a computer screen. */
export function AdminNav({ fresh }: { fresh: number }) {
  const active = useSection();
  return (
    <nav className="admin-nav" aria-label="Manage">
      {SECTIONS.map(([href, label, Icon]) => (
        <Link key={href} href={href} aria-current={href === active ? "page" : undefined}>
          <Icon />{label}{href === "/admin/carts" && <Badge n={fresh} />}
        </Link>
      ))}
    </nav>
  );
}

/** The bar under the thumb on a phone. The rest is one tap away, under More. */
export function TabBar({ fresh }: { fresh: number }) {
  const active = useSection();
  const path = usePathname();
  const tab = (href: string, label: string, Icon: () => React.ReactNode, on: boolean, n = 0) => (
    <Link href={href} aria-current={on ? "page" : undefined}><span><Icon /><Badge n={n} /></span>{label}</Link>
  );
  const main = ["/admin", "/admin/watches", "/admin/carts"];
  const adding = path === "/admin/watches/new";
  return (
    <nav className="tab-bar" aria-label="Manage on a phone">
      {tab("/admin", "Home", HomeIcon, active === "/admin")}
      {tab("/admin/watches", "Watches", WatchIcon, active === "/admin/watches" && !adding)}
      {tab("/admin/watches/new", "Add", PlusIcon, adding)}
      {tab("/admin/carts", "Enquiries", InboxIcon, active === "/admin/carts", fresh)}
      {tab("/admin/more", "More", MoreIcon, !main.includes(active))}
    </nav>
  );
}
