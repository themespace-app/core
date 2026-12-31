import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { rgb } from "../lib/theme";
import { readSchemes } from "./schemes";

/**
 * Writes data/originals.json, the colours Tinted Theming has wrong, from its schemes and
 * mbadolato/iTerm2-Color-Schemes:
 *   npm run originals -- <schemes folder> <iTerm2 folder>
 * The committed file came from the commit in scripts/catalog.ts and from
 * 76947939522a9f595f907b032e9afc0f9ccdd3d1.
 *
 * Tinted Theming filled in a gray for the text of the terminal schemes it converted.
 */
// Checked by hand, each against its own project.
const byHand: Record<string, Record<string, string>> = {
  // primer/primitives 11.10.0, dark-dimmed
  "github-dark-dimmed": { base00: "#212830", base01: "#262c36" },
  // Its iTerm2 version, which has another black
  brogrammer: { base05: "#d6dbe5" },
  // kaicataldo/material.vim
  "material-lighter": { base05: "#90a4ae" },
  "material-palenight": { base05: "#a6accd" },
  // jolaleye/horizon-theme-vscode
  "horizon-dark": { base05: "#d5d8da" },
  "horizon-light": { base05: "#06060c" },
  "horizon-terminal-dark": { base05: "#d5d8da" },
  "horizon-terminal-light": { base05: "#06060c" },
};

const plain = (name: string) =>
  name
    .toLowerCase()
    .replace(/\+/g, "plus")
    .replace(/[^a-z0-9]/g, "");
const near = (a: string, b: string, much: number) =>
  Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])) <= much;
const [schemes, iterm] = process.argv.slice(2);
const folder = join(iterm, "windowsterminal");
const others = new Map(
  readdirSync(folder).map((file) => [
    plain(basename(file, ".json")),
    JSON.parse(readFileSync(join(folder, file), "utf8")) as Record<
      string,
      string
    >,
  ]),
);
const found: typeof byHand = {};
for (const { slug, name, variant, palette } of readSchemes(schemes)) {
  const color = (key: string) =>
    `#${palette[`base0${key}`].replace("#", "")}`.toLowerCase();
  const same = [slug, name, slug + variant]
    .map((n) => others.get(plain(n)))
    .find((other) => other && near(other.background, color("0"), 6));
  if (!same) continue;
  // Two themes can share a name and a black page, so most of their other colours must match too.
  const ansi = ["red", "green", "yellow", "blue", "purple", "cyan"].flatMap(
    (n) => [same[n], same[`bright${n[0].toUpperCase()}${n.slice(1)}`]],
  );
  const shared = ["8", "A", "B", "C", "D", "E"].filter((key) =>
    ansi.some((c) => near(c, color(key), 8)),
  );
  const text = same.foreground.toLowerCase();
  if (shared.length >= 4 && !near(text, color("5"), 12))
    found[slug] = { base05: text };
}
const all = Object.entries({ ...found, ...byHand }).sort(([a], [b]) =>
  a.localeCompare(b),
);
writeFileSync(
  new URL("../data/originals.json", import.meta.url),
  JSON.stringify(Object.fromEntries(all), null, 2) + "\n",
);
console.log(`${all.length} schemes corrected.`);
