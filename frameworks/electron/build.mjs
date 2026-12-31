/** Builds the native part for this computer, and puts it where `index.js` looks. */
import { execFileSync } from "node:child_process";
import { copyFileSync, rmSync } from "node:fs";
import { join } from "node:path";

copyFileSync(join(import.meta.dirname, "../../js/THIRD_PARTY_NOTICES.md"), join(import.meta.dirname, "THIRD_PARTY_NOTICES.md"));
if (process.platform !== "linux") {
  console.log("The hub works on Linux only, so there's nothing to build here.");
  process.exit();
}
const folder = join(import.meta.dirname, "native");
const said = execFileSync("cargo", ["build", "--release", "--locked", "--message-format=json-render-diagnostics"], {
  cwd: folder,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
  maxBuffer: 1e8,
});
const built = said
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line))
  .findLast(({ target, filenames }) => target?.name === "themespace_electron" && filenames);
const to = join(folder, `linux-${process.arch}.node`);
// An app that runs has the old one open, and writing into that would crash it.
rmSync(to, { force: true });
copyFileSync(built.filenames.find((file) => file.endsWith(".so")), to);
