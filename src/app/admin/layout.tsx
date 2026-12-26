import type { Metadata } from "next";
import "./admin.css";

// Lets him put the admin on the Home Screen of his phone, where it opens like an app.
export const metadata: Metadata = { manifest: "/admin.webmanifest", appleWebApp: { title: "Shop admin", statusBarStyle: "default" } };

// Admin pages show private data, so none of them is ever kept in a cache.
export const dynamic = "force-dynamic";

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return children;
}
