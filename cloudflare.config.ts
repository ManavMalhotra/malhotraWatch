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
    // Every visit and every error is written down for 7 days: Cloudflare dashboard, Workers, malhotra-watch, Observability.
    // Free up to 0.5 GB a day; above that Cloudflare stops writing until the next day and charges nothing on the free plan.
    observability: {
      enabled: true,
      // What buyers type into the search stays out of the logs.
      redactQueryString: true,
      logs: { enabled: true, invocationLogs: true, headSamplingRate: 1 },
      // Shows how long the database and storage took for a visit.
      traces: { enabled: true, headSamplingRate: 0.2 },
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
