import { writeFileSync } from "node:fs";
import originals from "../data/originals.json";
import { catalogFrom } from "../lib/catalog-source";
import { readSchemes } from "./schemes";

/**
 * Writes data/catalog.json from a checkout of tinted-theming/schemes:
 *   npm run catalog -- <folder>
 * The committed file came from 6f92e2d42f1ecff784a7a7b2e1dc9da00a97b8b6.
 */
const schemes = readSchemes(process.argv[2] ?? "");
const { themes, left } = catalogFrom(schemes, originals);
writeFileSync(
  new URL("../data/catalog.json", import.meta.url),
  "[\n" + themes.map((t) => JSON.stringify(t)).join(",\n") + "\n]\n",
);
console.log(`${themes.length} themes from ${schemes.length} schemes.`);
for (const [why, slugs] of Object.entries(left))
  console.log(`Left out, ${why}: ${slugs.join(", ")}`);
