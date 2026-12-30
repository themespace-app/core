/** Builds `dist` with the web panel inside, so an app installs this package alone. */
import { execFileSync } from "node:child_process";
import { cpSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const web = "node_modules/@themespace/web";

for (const old of ["dist", "src/web"]) rmSync(old, { recursive: true, force: true });
// Kept as built: `.` and `./core` share its files, and so one space. The element isn't offered here.
cpSync(`${web}/dist`, "src/web", { recursive: true, filter: (file) => !/element\.(d\.ts|js)$/.test(file) });
execFileSync("npx", ["tsc", "--declaration", "--rootDir", "src", "--outDir", "dist", "--project", "tsconfig.build.json"], { stdio: "inherit" });
cpSync("src/web", "dist/web", { recursive: true });
cpSync(`${web}/THIRD_PARTY_NOTICES.md`, "dist/THIRD_PARTY_NOTICES.md");
