import { writeFileSync } from "node:fs";
import free from "../data/free-themes.json";
import originals from "../data/originals.json";
import { catalogFrom, freeThemes, type FreeTheme } from "../lib/catalog-source";
import { readSchemes } from "./schemes";

/**
 * Writes data/catalog.json from a checkout of tinted-theming/schemes:
 *   npm run catalog -- <folder>
 * The committed file came from 6f92e2d42f1ecff784a7a7b2e1dc9da00a97b8b6.
 *
 * The themes in data/free-themes.json are added to them. Their colors were read from each
 * project's own files, at the commit in data/collections.json.
 */
const schemes = readSchemes(process.argv[2] ?? "");
const { themes: tinted, left } = catalogFrom(schemes, originals);
const more = freeThemes(free as unknown as FreeTheme[]);
const themes = [...tinted, ...more.themes].sort((a, b) =>
  a.id.localeCompare(b.id),
);
const ids = new Set<string>();
for (const { id } of themes) {
  if (ids.has(id)) throw new Error(`Two themes are called ${id}.`);
  ids.add(id);
}
left["text too faint"].push(...more.left);
writeFileSync(
  new URL("../data/catalog.json", import.meta.url),
  "[\n" + themes.map((t) => JSON.stringify(t)).join(",\n") + "\n]\n",
);
console.log(
  `${tinted.length} themes from ${schemes.length} schemes, ${more.themes.length} from the other collections.`,
);
for (const [why, slugs] of Object.entries(left))
  console.log(`Left out, ${why}: ${slugs.join(", ")}`);
