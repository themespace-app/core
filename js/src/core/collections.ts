import sources from "../../../data/collections.json";
import type { Theme } from "../../../lib/theme";

/** Themes that belong together. */
export type Collection = { name: string; themes: Theme[] };

/** Widely known themes, in the order they're shown. */
const classics = [
  "Catppuccin",
  "Tokyo Night",
  "Dracula",
  "Nord",
  "Gruvbox",
  "Rosé Pine",
  "Solarized",
  "Atom One Dark",
  "Kanagawa",
  "Everforest",
  "GitHub",
  "Monokai",
  "Ayu",
  "SynthWave '84",
  "Flexoki",
  "Vesper",
];
/** By how their themes' names start. */
const families = [
  "Atelier",
  "Black Metal",
  "Catppuccin",
  "Da One",
  "Everforest",
  "GitHub",
  "Gruvbox",
  "Lumina",
  "Material",
  "Nightfox",
  "Rosé Pine",
  "Stranger Theme",
  "Tokyo Night",
  "Windows",
];
const startOf = (family: string) => {
  // Material Dark is a theme of its own, not one of that family.
  if (family === "Material") return /^material(?! dark$)(?![\p{L}\p{N}])/iu;
  if (family === "Nightfox") return /^(night|carbon|dawn|day|dusk|nord|tera)fox$/i;
  return new RegExp(`^${family}(?![\\p{L}\\p{N}])`, "iu");
};

/**
 * What a browser calls the themes people publish on ThemeSpace. It's shown after the
 * first two of the others, and `collections` doesn't have it: those are online.
 */
export const community = "Community";

/** The collections that have any of these themes. The Rust crate has the same ones. */
export function collections(themes: readonly Theme[]): Collection[] {
  const known = classics.flatMap((name) => themes.filter((t) => t.name === name));
  const all: Collection[] = [
    { name: "Classics", themes: known },
    { name: "ThemeSpace", themes: themes.filter((t) => t.author === "ThemeSpace") },
    ...families.map((name) => {
      const start = startOf(name);
      return { name, themes: themes.filter((t) => start.test(t.name)) };
    }),
    ...sources.map(({ name }) => ({
      name,
      themes: themes.filter((t) => t.description.endsWith(`from the ${name} collection.`)),
    })),
  ];
  return all.filter((collection) => collection.themes.length > 0);
}
