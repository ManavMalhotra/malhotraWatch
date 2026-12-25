// A stand-in for Neon on this computer: a real Postgres (PGlite) that speaks Neon's HTTP protocol,
// so the site runs the same database code here as it will online. Never used in production.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";
import { PGlite } from "@electric-sql/pglite";

// Neon sends every value back as text and lets the driver convert it, so do the same.
const asText = Object.fromEntries(Array.from({ length: 6000 }, (_, oid) => [oid, (value) => value]));

export async function startLocalDb({ port = 4444, dir = ".local-db" } = {}) {
  const db = new PGlite(dir);
  await db.exec(readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));

  const run = async (client, { query, params }) => {
    const result = await client.query(query, params, { rowMode: "array", parsers: asText });
    return {
      command: query.trim().split(/\s+/)[0].toUpperCase(),
      rowCount: result.rows.length || result.affectedRows || 0,
      rows: result.rows,
      fields: result.fields.map(({ name, dataTypeID }) => ({ name, dataTypeID })),
      rowAsArray: true,
    };
  };

  const server = createServer(async (request, response) => {
    const reply = (status, body) => {
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(body));
    };
    try {
      if (request.method !== "POST" || request.url !== "/sql") return reply(404, { message: "Not found" });
      let raw = "";
      for await (const chunk of request) raw += chunk;
      const body = JSON.parse(raw);
      if (!body.queries) return reply(200, await run(db, body));
      const results = await db.transaction(async (tx) => {
        const all = [];
        for (const one of body.queries) all.push(await run(tx, one));
        return all;
      });
      reply(200, { results });
    } catch (error) {
      reply(400, { message: error.message, code: error.code, severity: error.severity });
    }
  });
  await new Promise((ready, fail) => server.once("error", fail).listen(port, "127.0.0.1", ready));
  console.log(`Local database on 127.0.0.1:${port}, saved in ${dir}/`);
  return { db, close: () => (server.close(), db.close()) };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await startLocalDb();
