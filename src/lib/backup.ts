import "server-only";
import { getRaw, setRaw } from "./data";
import { transaction } from "./db";
import { today } from "./pricing";
import { bucket } from "./storage";

const TABLES = ["settings", "watches", "watch_images", "collections", "collection_watches", "promos", "carts", "stats", "sales", "images"];

export async function makeBackup() {
  const rows = await transaction(TABLES.map((t) => [`select * from ${t}`]));
  return JSON.stringify({ made: new Date().toISOString(), tables: Object.fromEntries(TABLES.map((t, i) => [t, rows[i]])) });
}

/** Runs when the shop opens the admin pages and the last copy is a week old. */
export async function weeklyBackup() {
  const last = await getRaw("lastBackupAt");
  if (last && Date.now() - Date.parse(last) < 7 * 86_400_000) return last;
  const now = new Date().toISOString();
  await bucket().put(`backups/${today()}.json`, await makeBackup(), { httpMetadata: { contentType: "application/json" } });
  await setRaw("lastBackupAt", now);
  return now;
}
