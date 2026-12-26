import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE = "mw_admin";
const DAYS = 365;

const secret = () => {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return value;
};

const digest = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

export function passwordMatches(input: string) {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || expected.length < 12) throw new Error("ADMIN_PASSWORD must be at least 12 characters");
  return same(input, expected);
}

// The password is part of the signature, so changing it signs every phone out.
const sign = (expires: string) =>
  createHmac("sha256", secret()).update(`${expires}.${process.env.ADMIN_PASSWORD}`).digest("hex");

export async function startSession() {
  const expires = String(Date.now() + DAYS * 86_400_000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.SITE_URL?.startsWith("https://") ?? false,
    path: "/", maxAge: DAYS * 86_400,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin() {
  const [expires, signature] = ((await cookies()).get(COOKIE)?.value ?? "").split(".");
  return Boolean(expires && signature && Number(expires) > Date.now() && same(signature, sign(expires)));
}

export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
