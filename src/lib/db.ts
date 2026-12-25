import "server-only";
import { neon, neonConfig, type NeonQueryFunction } from "@neondatabase/serverless";

// biome-ignore lint/suspicious/noExplicitAny: rows are shaped by the SQL that asks for them.
export type Row = Record<string, any>;
export type Statement = [text: string, params?: unknown[]];

function connect(): NeonQueryFunction<false, false> {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const { hostname } = new URL(url);
  // On this computer the database is a small stand-in (scripts/local-db.mjs) without TLS.
  if (hostname === "127.0.0.1" || hostname === "localhost")
    neonConfig.fetchEndpoint = (host, port) => `http://${host}:${port}/sql`;
  return neon(url);
}

export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  return (await connect().query(text, params)) as T[];
}

/** All statements run in one round trip and either all succeed or none do. */
export async function transaction(statements: Statement[]): Promise<Row[][]> {
  const sql = connect();
  return (await sql.transaction(statements.map(([text, params]) => sql.query(text, params ?? [])))) as Row[][];
}
