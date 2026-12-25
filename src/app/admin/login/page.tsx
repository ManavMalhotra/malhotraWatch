import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminForm } from "@/components/admin-form";
import { isAdmin } from "@/lib/auth";
import { login } from "../actions";

export const metadata: Metadata = { title: "Shop login", robots: { index: false } };

export default async function Login() {
  if (await isAdmin()) redirect("/admin");
  return (
    <main className="admin login">
      <h1>Shop login</h1>
      <AdminForm action={login} submit="Log in">
        <label>Password<input type="password" name="password" required autoComplete="current-password" autoFocus /></label>
      </AdminForm>
    </main>
  );
}
