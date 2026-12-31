import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { Scheme } from "../lib/catalog-source";

/** Every scheme in a checkout of tinted-theming/schemes. */
export function readSchemes(folder: string): Scheme[] {
  const read = (kind: string): Scheme[] =>
    readdirSync(join(folder, kind))
      .sort()
      .filter((file) => /\.ya?ml$/.test(file))
      .map((file) => ({
        ...(parse(readFileSync(join(folder, kind, file), "utf8")) as Omit<
          Scheme,
          "slug"
        >),
        slug: file.replace(/\.ya?ml$/, ""),
      }));
  // base24 is base16 with eight more terminal colours, which aren't used here.
  const base16 = read("base16");
  const names = new Set(base16.map((s) => s.slug));
  return [...base16, ...read("base24").filter((s) => !names.has(s.slug))];
}
