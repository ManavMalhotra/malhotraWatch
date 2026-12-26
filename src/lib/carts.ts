import "server-only";
import { randomInt } from "node:crypto";
import { query } from "./db";
import { MAX_ITEMS, summarise } from "./pricing";
import type { CartItem, Watch, WatchSummary } from "./types";
import type { CartStatus } from "./cart-status";

export const cleanIds = (value: unknown) =>
  [...new Set(Array.isArray(value) ? value.map(Number) : [])]
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, MAX_ITEMS);

/** Today's price and stock for the watches in a list, in the order they were added. */
export const pick = (visible: Watch[], ids: number[]): WatchSummary[] =>
  ids.flatMap((id) => visible.filter((w) => w.id === id).map(summarise));

// No 0/O or 1/I/L, so a code can be read out over the phone.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => Array.from({ length: 8 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");

export const isCode = (value: string) => new RegExp(`^[${ALPHABET}]{8}$`).test(value);

export async function saveCart(items: CartItem[], ref: string, sent: boolean) {
  if (Math.random() < 0.02) await query("delete from carts where created_at < now() - interval '90 days' and status <> 'sold'");
  const code = newCode();
  await query("insert into carts (code, items, ref, sent) values ($1, $2::jsonb, $3, $4)", [
    code, JSON.stringify(items), ref, sent,
  ]);
  return code;
}

export type SavedCart = { code: string; items: CartItem[]; ref: string; sent: boolean; at: string; status: CartStatus; note: string };

const columns = "code, items, ref, sent, status, note, to_char(created_at at time zone 'Asia/Kolkata', 'DD Mon, HH12:MI am') as at";

/** The public link stops working after 30 days. */
export async function openCart(code: string) {
  if (!isCode(code)) return null;
  const rows = await query<Omit<SavedCart, "status" | "note">>(
    "select code, items, ref, sent from carts where code = $1 and expires_at > now()", [code]);
  return rows[0] ?? null;
}

export const newCarts = async () =>
  (await query<{ n: number }>("select count(*)::int as n from carts where sent and status = 'new'"))[0].n;

export function recentCarts(search: string, status?: CartStatus) {
  const code = search.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return code
    ? query<SavedCart>(`select ${columns} from carts where code like $1 order by created_at desc limit 50`, [`${code}%`])
    : query<SavedCart>(`select ${columns} from carts where sent and ($1::text is null or status = $1) order by status = 'new' desc, created_at desc limit 50`, [status ?? null]);
}
