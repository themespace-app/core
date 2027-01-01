import sources from "../data/collections.json";
import {
  contrast,
  mix,
  parseTheme,
  presets,
  resolve,
  slugify,
  type Appearance,
  type Palette,
  type Theme,
} from "./theme";

/** A base16 or base24 scheme file (https://github.com/tinted-theming/schemes). */
export type Scheme = {
  slug: string;
  name: string;
  author: string;
  variant: Appearance;
  palette: Record<string, string>;
};

/** The scheme's own colour, moved toward the text until it can be read. */
function readable(color: string, background: string, text: string, much = 4.5) {
  for (let step = 0; step <= 1; step += 0.05) {
    const next = mix(color, text, step);
    if (contrast(next, background) >= much) return next;
  }
  return text;
}

/** The scheme's panel colour, moved toward the page until text on it can be read. */
function panel(color: string, background: string, text: string, quiet: string) {
  // Some schemes have a terminal's red or green here, which isn't a shade of the page.
  if (contrast(color, background) >= 3.5) color = mix(background, text, 0.06);
  for (let step = 0; step < 1; step += 0.05) {
    const next = mix(color, background, step);
    if (contrast(text, next) >= 4.5 && contrast(quiet, next) >= 3) return next;
  }
  return background;
}

function paletteFrom(
  scheme: Scheme,
  original: Record<string, string> = {},
): Palette | null {
  const own = (key: string) => {
    const color = scheme.palette[`base0${key}`];
    return (color.startsWith("#") ? color : `#${color}`).toLowerCase();
  };
  if (!["5", "6", "7"].some((key) => contrast(own(key), own("0")) >= 4.5))
    return null;
  const base = (key: string) => original[`base0${key}`] ?? own(key);
  const background = base("0");
  const text = base("5");
  const foreground =
    contrast(text, background) >= 4.5
      ? text
      : // A little past readable, so panels and quieter text still differ from it.
        readable(
          text,
          background,
          scheme.variant === "dark" ? "#ffffff" : "#000000",
          5.5,
        );
  const muted = readable(base("4"), background, foreground);
  return {
    background,
    surface: panel(base("1"), background, foreground, muted),
    accent: base("D"),
    foreground,
    muted,
    success: base("B"),
    warning: base("A"),
    error: base("8"),
    // Where base16 says which colour a role has, ours is not worked out.
    overrides: {
      info: base("C"),
      syntaxKeyword: base("E"),
      syntaxString: base("B"),
      syntaxNumber: base("9"),
      syntaxFunction: base("D"),
      syntaxType: base("A"),
      syntaxComment: base("3"),
      ansi5: base("E"),
      ansi6: base("C"),
      ansi8: base("3"),
      ansi15: base("7"),
    },
  };
}

/** "Ayu Dark" and "Ayu Light" are one theme. */
const family = (slug: string) =>
  slug.replace(/-(dark|light)(?=-|$)/, "").replace(/^one$/, "onedark");
const capital = (name: string) =>
  name === name.toLowerCase()
    ? name.replace(/(^|[ -])\p{L}/gu, (c) => c.toUpperCase())
    : name;
const plain = (name: string) =>
  name
    .replace(/\s*[-,(]*\s*\b(dark|light)\b\)?/i, "")
    .replace(/\s+/g, " ")
    .trim();

/** `originals` has what a scheme gets wrong about the theme it copies, by its slug. */
export function catalogFrom(
  schemes: Scheme[],
  originals: Record<string, Record<string, string>> = {},
) {
  const left: Record<string, string[]> = {
    "already a starter": [],
    "text too faint": [],
  };
  const starters = new Set(presets.flatMap((p) => [p.id, slugify(p.name)]));
  const groups = new Map<string, Scheme[]>();
  for (const scheme of schemes) {
    const key = family(scheme.slug);
    const group = groups.get(key) ?? [];
    // A third version of the same scheme, or a second dark one, stands alone.
    if (group.some((s) => s.variant === scheme.variant) || group.length === 2)
      groups.set(scheme.slug, [scheme]);
    else groups.set(key, [...group, scheme]);
  }
  const themes: Theme[] = [];
  for (const [key, group] of groups) {
    if (starters.has(key)) {
      left["already a starter"].push(...group.map((s) => s.slug));
      continue;
    }
    const modes: Theme["modes"] = {};
    for (const scheme of group) {
      const palette = paletteFrom(scheme, originals[scheme.slug]);
      if (palette) modes[scheme.variant] = palette;
      else left["text too faint"].push(scheme.slug);
    }
    const kept = group.filter((s) => modes[s.variant]);
    if (!kept.length) continue;
    const name = capital(
      kept.length === 2 ? plain(kept[0].name) : kept[0].name,
    );
    const author =
      kept[0].author
        // Names only: some list an address too.
        .replace(/\s*[(<][^)>]*(@|https?:|www\.|\.[a-z]{2,})[^)>]*[)>]/gi, "")
        .replace(/\s*,?\s*https?:\S+/gi, "")
        .replace(/\S+@\S+\.\S+/g, "")
        .trim()
        .slice(0, 80) || "Unknown";
    themes.push(
      parseTheme({
        schemaVersion: 1,
        id: kept.length === 2 ? key : kept[0].slug,
        name,
        description: `${name}, from the Tinted Theming collection.`,
        author,
        license: "MIT",
        defaultAppearance: modes.dark ? "dark" : "light",
        modes,
        fonts: {},
        style: { size: 14, radius: 8, spacing: 4, shadow: 0.2, motion: 150 },
        targets: [],
      }),
    );
  }
  return { themes: themes.sort((a, b) => a.id.localeCompare(b.id)), left };
}

/** A theme from one of the other free collections in data/collections.json. */
export type FreeTheme = {
  from: string;
  name: string;
  author: string;
  modes: Partial<Record<Appearance, Record<string, string | string[]>>>;
};

/** Their own colors. Only text that can't be read, and roles they don't have, are worked out. */
function freePalette(
  own: Record<string, string | string[]>,
  appearance: Appearance,
): Palette | null {
  const { ansi = [], ...rest } = own;
  const { background, surface, accent, muted, ...more } = rest as Record<
    string,
    string
  >;
  const { foreground: text, success, warning, error, ...overrides } = more;
  if (contrast(text, background) < 3) return null;
  const foreground = readable(
    text,
    background,
    appearance === "dark" ? "#ffffff" : "#000000",
  );
  const quiet = readable(
    muted ?? mix(foreground, background, 0.4),
    background,
    foreground,
  );
  // Tailwind's, which the projects without these are made for.
  const worked = (own: string | undefined, dark: string, light: string) =>
    own ??
    readable(appearance === "dark" ? dark : light, background, foreground);
  return {
    background,
    surface: panel(
      surface ?? mix(background, foreground, 0.06),
      background,
      foreground,
      quiet,
    ),
    accent,
    foreground,
    muted: quiet,
    success: worked(success, "#4ade80", "#16a34a"),
    warning: worked(warning, "#fbbf24", "#d97706"),
    error,
    overrides: {
      ...overrides,
      ...Object.fromEntries(
        (ansi as string[]).map((color, i) => [`ansi${i}`, color]),
      ),
    },
  };
}

const licenseOf = (from: string) =>
  sources.find(({ name }) => name === from)!.license as Theme["license"];

export function freeThemes(all: FreeTheme[]) {
  const left: string[] = [];
  const themes = all.flatMap(({ from, name, author, modes: own }) => {
    const modes: Theme["modes"] = {};
    for (const appearance of ["dark", "light"] as const) {
      const colors = own[appearance];
      const palette = colors && freePalette(colors, appearance);
      if (palette) modes[appearance] = palette;
      else if (colors) left.push(`${name} (${appearance})`);
    }
    if (!modes.dark && !modes.light) return [];
    const theme = parseTheme({
      schemaVersion: 1,
      // With the project's name, as "Night" is likely what someone calls their own.
      id: slugify(name).startsWith(slugify(from).split("-")[0])
        ? slugify(name)
        : slugify(`${from} ${name}`),
      name,
      description: `${name}, from the ${from} collection.`,
      author,
      license: licenseOf(from),
      defaultAppearance: modes.dark ? "dark" : "light",
      modes,
      fonts: {},
      style: { size: 14, radius: 8, spacing: 4, shadow: 0.2, motion: 150 },
      targets: [],
    });
    // Some have no colors for code. What's worked out for them has to be readable too.
    for (const [appearance, palette] of Object.entries(theme.modes)) {
      const colors = resolve(theme, appearance as Appearance);
      for (const role of Object.keys(colors))
        if (role.startsWith("syntax") && !palette.overrides[role]) {
          const { background, foreground } = palette;
          const color = readable(colors[role], background, foreground);
          if (color !== colors[role]) palette.overrides[role] = color;
        }
    }
    return theme;
  });
  return { themes, left };
}
