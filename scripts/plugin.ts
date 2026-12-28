import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { pluginFiles } from "../lib/plugin-files";

const [app, folder] = process.argv.slice(2);
if (!app || !folder) throw new Error("Say which app and where: npm run plugin -- neovim ../themespace.nvim");
for (const [file, text] of Object.entries(pluginFiles(app))) {
  const path = resolve(folder, file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log(path);
}
