// Creates the tables in the database named by DATABASE_URL. Safe to run again.
import { readFileSync } from "node:fs";
import { neon, neonConfig } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Set DATABASE_URL first.");
if (["127.0.0.1", "localhost"].includes(new URL(url).hostname))
  neonConfig.fetchEndpoint = (host, port) => `http://${host}:${port}/sql`;

const sql = neon(url);
const statements = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
  .replace(/--.*$/gm, "").split(";").map((s) => s.trim()).filter(Boolean);
await sql.transaction(statements.map((s) => sql.query(s)));
console.log(`Database ready (${statements.length} statements).`);
