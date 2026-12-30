/** Builds `dist`, the package itself, with the web panel inside. */
import { execFileSync } from "node:child_process";
import { cpSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const web = "node_modules/@themespace/web";

execFileSync("npx", ["ng-packagr", "-p", "ng-package.json", "-c", "tsconfig.json"], { stdio: "inherit" });
// ng-packagr leaves other packages out. The wrapper and `./core` have to use the same files,
// or an app would have two spaces.
for (const name of readdirSync("dist", { recursive: true, encoding: "utf8" })) {
  if (!/\.(d\.ts|mjs)$/.test(name)) continue;
  const path = join("dist", name),
    to = relative(dirname(path), "dist/web/index.js").replaceAll("\\", "/");
  writeFileSync(path, readFileSync(path, "utf8").replace(/(["'])@themespace\/web\1/g, `"${to.startsWith(".") ? to : `./${to}`}"`));
}
// The element isn't offered here.
cpSync(`${web}/dist`, "dist/web", { recursive: true, filter: (file) => !/element\.(d\.ts|js)$/.test(file) });
cpSync(`${web}/THIRD_PARTY_NOTICES.md`, "dist/THIRD_PARTY_NOTICES.md");
