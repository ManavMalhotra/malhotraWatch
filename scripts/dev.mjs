// `npm run dev`: the local database (only if DATABASE_URL points at this computer), then the site.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { startLocalDb } from "./local-db.mjs";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
const url = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
if (url && ["127.0.0.1", "localhost"].includes(url.hostname)) await startLocalDb({ port: Number(url.port) || 4444 });

const mode = process.argv[2] === "preview" ? "preview" : "dev";
spawn(process.execPath, ["node_modules/vite/bin/vite.js", mode, "--port", "3001", "--strictPort"], { stdio: "inherit" })
  .on("exit", (code) => process.exit(code ?? 0));
