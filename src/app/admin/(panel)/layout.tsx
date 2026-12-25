import type { Metadata } from "next";
import Link from "next/link";
import { AdminNav } from "@/components/admin-nav";
import { requireAdmin } from "@/lib/auth";
import { logout } from "../actions";

export const metadata: Metadata = { title: "Manage shop", robots: { index: false } };

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="admin">
      <header className="admin-top">
        <Link href="/" target="_blank">See website</Link>
        <form action={logout}><button className="link">Log out</button></form>
      </header>
      <AdminNav />
      <main>{children}</main>
    </div>
  );
}
