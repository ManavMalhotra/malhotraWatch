import "server-only";
import { query } from "./db";
import { today } from "./pricing";

export const KINDS = ["add", "wa", "miss", "wanted", "ref"] as const;
export type Kind = (typeof KINDS)[number];

export async function count(kind: Kind, key: string) {
  await query(
    `insert into stats (day, kind, key, n) values ($1, $2, $3, 1)
     on conflict (day, kind, key) do update set n = stats.n + 1`,
    [today(), kind, key],
  );
}

export function topSince(kind: Kind, since: string, limit = 15) {
  return query<{ key: string; n: number }>(
    `select key, sum(n)::int as n from stats where kind = $1 and day >= $2
     group by key order by n desc, key limit $3`,
    [kind, since, limit],
  );
}
