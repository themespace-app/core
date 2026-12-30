import { themeScript } from "@themespace/vue/core";

export default defineNuxtConfig({
  compatibilityDate: "2026-12-01",
  telemetry: false,
  css: ["@themespace/vue/styles.css"],
  app: { head: { script: [{ innerHTML: themeScript() }] } },
});
