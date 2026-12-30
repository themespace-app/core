import { themeScript } from "@themespace/web/core";

export default function (config) {
  config.addGlobalData("themeScript", themeScript());
  config.addPassthroughCopy({
    "app.js": "app.js",
    "node_modules/@themespace/web/dist/*.{js,css}": "themespace",
    "node_modules/@hotwired/turbo/dist/turbo.es2017-esm.js": "turbo.js",
  });
}
