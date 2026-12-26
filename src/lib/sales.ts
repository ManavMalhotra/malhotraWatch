import "server-only";
import { query } from "./db";
import { today } from "./pricing";

export type Sale = { id: number; watch_id: number | null; title: string; price: number; cost: number | null; source: string; note: string; sold_on: string };

const columns = "id, watch_id, title, price, cost, source, note, sold_on";

export const isMonth = (value: unknown): value is string => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(value ?? ""));

/** The month before or after, as "2026-12". */
export function shiftMonth(month: string, by: number) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + by, 1)).toISOString().slice(0, 7);
}

export const thisMonth = () => today().slice(0, 7);

export const salesIn = (month: string) =>
  query<Sale>(`select ${columns} from sales where sold_on like $1 order by sold_on desc, id desc`, [`${month}-%`]);

export const allSales = () => query<Sale>(`select ${columns} from sales order by sold_on desc, id desc`);

export const getSale = async (id: number) => (await query<Sale>(`select ${columns} from sales where id = $1`, [id]))[0];

export function totals(sales: Pick<Sale, "price" | "cost">[]) {
  const known = sales.filter((s) => s.cost !== null);
  return {
    count: sales.length,
    money: sales.reduce((sum, s) => sum + s.price, 0),
    /** Only from sales where the shop wrote what it paid. */
    profit: known.length ? known.reduce((sum, s) => sum + s.price - s.cost!, 0) : null,
    known: known.length,
  };
}
