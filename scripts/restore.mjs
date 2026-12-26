// Puts a backup file back into an EMPTY database. It refuses to write over a database that has watches.
// node --env-file=.env.live scripts/restore.mjs path/to/backup.json
import { readFileSync } from "node:fs";
import { neon, neonConfig } from "@neondatabase/serverless";

const [file] = process.argv.slice(2);
const url = process.env.DATABASE_URL;
if (!file || !url) throw new Error("Usage: node --env-file=.env.live scripts/restore.mjs <backup.json>");
if (["127.0.0.1", "localhost"].includes(new URL(url).hostname))
  neonConfig.fetchEndpoint = (host, port) => `http://${host}:${port}/sql`;

const sql = neon(url);
const { tables } = JSON.parse(readFileSync(file, "utf8"));
const [{ n }] = await sql.query("select count(*)::int as n from watches");
if (n) throw new Error("This database already has watches. Restore only into an empty one.");

const TABLES = ["settings", "watches", "watch_images", "collections", "collection_watches", "promos", "carts", "stats", "sales", "images"];
const statements = [];
for (const table of TABLES) {
  for (const row of tables[table] ?? []) {
    const columns = Object.keys(row);
    if (!columns.every((c) => /^[a-z_]+$/.test(c))) throw new Error("This is not a backup file from the shop.");
    statements.push(sql.query(
      `insert into ${table} (${columns.join(", ")}) values (${columns.map((_, i) => `$${i + 1}`).join(", ")}) on conflict do nothing`,
      columns.map((c) => (row[c] !== null && typeof row[c] === "object" ? JSON.stringify(row[c]) : row[c])),
    ));
  }
}
// The photos themselves stay in storage. Copies made before 2026-12-26 have no photo list, so it is rebuilt here.
statements.push(sql.query(`insert into images (id)
  select image_id from watch_images union select video from watches where video <> '' union select image_id from collections where image_id is not null
  union select image_id from promos where image_id is not null
  union select unnest(string_to_array(value, ',')) from settings where key = 'shopPhotos' and value <> '' on conflict do nothing`));
// New rows must get numbers after the restored ones.
for (const table of ["watches", "collections", "promos", "sales"])
  statements.push(sql.query(`select setval(pg_get_serial_sequence('${table}', 'id'), coalesce(max(id), 1), max(id) is not null) from ${table}`));
await sql.transaction(statements);

const [done] = await sql.query("select (select count(*) from watches)::int as watches, (select count(*) from carts)::int as carts");
console.log(`Restored ${done.watches} watches and ${done.carts} carts.`);
