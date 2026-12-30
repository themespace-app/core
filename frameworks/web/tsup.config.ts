import { appendFileSync, copyFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "tsup";

const preact = (path: string) => fileURLToPath(import.meta.resolve(path));

export default defineConfig({
  entry: ["src/index.ts", "src/core.ts", "src/element.ts"],
  format: "esm",
  target: "es2022",
  dts: true,
  clean: true,
  splitting: true,
  minify: true,
  // The panel's own React source, on a runtime small enough to ship inside.
  noExternal: [/^preact/],
  esbuildOptions(options) {
    options.jsx = "automatic";
    options.alias = {
      "react/jsx-runtime": preact("preact/jsx-runtime"),
      "react-dom": preact("preact/compat"),
      react: preact("preact/compat"),
    };
  },
  onSuccess: async () => {
    copyFileSync("../../js/src/styles.css", "dist/styles.css");
    // Holds the panel's place until the page's scripts run.
    appendFileSync(
      "dist/styles.css",
      "\n@layer themespace {\n  .tsp-host {\n    display: block;\n  }\n  .tsp-host:empty {\n    min-height: 47rem;\n  }\n}\n",
    );
    copyFileSync("../../js/THIRD_PARTY_NOTICES.md", "THIRD_PARTY_NOTICES.md");
    appendFileSync(
      "THIRD_PARTY_NOTICES.md",
      `\n## Preact\n\nThe panel is drawn with Preact, https://preactjs.com\n\n${readFileSync(new URL("../LICENSE", import.meta.resolve("preact")), "utf8")}`,
    );
  },
});
