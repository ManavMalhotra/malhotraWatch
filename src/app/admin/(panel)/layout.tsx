import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav, TabBar } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { newCarts } from "@/lib/carts";
import { getSettings } from "@/lib/data";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Manage shop", robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const [fresh, { shopName }] = await Promise.all([newCarts(), getSettings()]);
  return (
    <div className="admin">
      <header className="admin-side">
        <p className="admin-shop">{shopName}</p>
        <AdminNav fresh={fresh} />
        <div className="admin-out">
          <Link href="/" target="_blank">See website</Link>
          <form action={logout}><button className="link">Log out</button></form>
        </div>
      </header>
      <main>{children}</main>
      <TabBar fresh={fresh} />
    </div>
  );
}
