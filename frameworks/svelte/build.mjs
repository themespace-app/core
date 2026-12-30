/** Builds `dist` with the web panel inside, so an app installs this package alone. */
import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const web = "node_modules/@themespace/web";

for (const old of ["dist", "src/web"]) rmSync(old, { recursive: true, force: true });
// Kept as built: `.` and `./core` share its files, and so one space. The element isn't offered here.
// It's beside `src/lib` as it will be beside `dist/src` and `dist/types`, so `../web` is right in all three.
cpSync(`${web}/dist`, "src/web", { recursive: true, filter: (file) => !/element\.(d\.ts|js)$/.test(file) });
cpSync("src/web", "dist/web", { recursive: true });
execFileSync("npx", ["svelte-package", "--preserve-output"], { stdio: "inherit" });
cpSync(`${web}/THIRD_PARTY_NOTICES.md`, "dist/THIRD_PARTY_NOTICES.md");
