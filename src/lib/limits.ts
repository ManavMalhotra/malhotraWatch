import "server-only";
import { query } from "./db";

/** True while `key` has been used no more than `max` times in the current window. */
export async function allow(key: string, max: number, seconds: number) {
  const slot = Math.floor(Date.now() / 1000 / seconds);
  if (Math.random() < 0.02) await query("delete from limits where expires_at < now()");
  const rows = await query<{ n: number }>(
    `insert into limits (key, slot, n, expires_at) values ($1, $2, 1, now() + make_interval(secs => $3))
     on conflict (key, slot) do update set n = limits.n + 1
     returning n`,
    [key, slot, seconds * 2],
  );
  return rows[0].n <= max;
}

export const forget = (key: string) => query("delete from limits where key = $1", [key]);
