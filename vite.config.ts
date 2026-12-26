import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { kvDataAdapter } from "@vinext/cloudflare/cache/kv-data-adapter";

/**
 * Photos are kept apart from the database: on this computer in a folder, online in R2. When `npm run dev` uses the live
 * database, its photos are only online, so missing ones are taken from the live shop. Empty in every real build.
 */
function photosFrom(command: string) {
  if (command !== "serve" || !existsSync(".env.local") || !existsSync(".env.live")) return "";
  const [here, live] = [".env.local", ".env.live"].map((file) => parseEnv(readFileSync(file, "utf8")));
  return here.DATABASE_URL && here.DATABASE_URL === live.DATABASE_URL ? live.SITE_URL ?? "" : "";
}

export default defineConfig(({ command }) => ({
  define: { __PHOTOS_FROM__: JSON.stringify(photosFrom(command)) },
  plugins: [
    vinext({
      cache: { data: kvDataAdapter() },
    }),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
}));
