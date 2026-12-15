import { bindings, defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "syndication-shortener",
    compatibilityDate: "2026-10-12",
    entrypoint: "worker.js",
    workersDev: false,
    previewUrls: false,
    domains: ["go.squeakyfiddlepro.me"],
    env: {
      ALLOWED_USERS: bindings.secret(),
      DISCORD_PUBLIC_KEY: bindings.secret(),
      DOMAIN: bindings.secret(),
      TURSO_AUTH_TOKEN: bindings.secret(),
      TURSO_URL: bindings.secret(),
    },
  },
});
