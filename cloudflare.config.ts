import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "malhotra-watch",
    entrypoint: "./worker.ts",
    compatibilityDate: "2026-12-25",
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      // Finished pages, so most visits do not touch the database.
      VINEXT_KV_CACHE: bindings.kv(),
      // Watch photos and weekly backups.
      PHOTOS: bindings.r2({ name: "malhotra-watch-photos" }),
      // Set on this computer in .env.local, and on Cloudflare as secrets.
      DATABASE_URL: bindings.secret(),
      ADMIN_PASSWORD: bindings.secret(),
      SESSION_SECRET: bindings.secret(),
      SITE_URL: bindings.secret(),
    },
  }),
});
