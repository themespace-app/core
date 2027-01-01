import catalog from "../data/catalog.json";
import { collections } from "./collections";
import { template, templateTargets } from "./app-templates";
import { ownTemplates } from "./own-templates";
import { mix, parseTheme, presets, readableOn, resolve, type Appearance, type Theme } from "./theme.js";

/**
 * What the plugins inside other apps carry, so they work without the hub: every theme
 * ThemeSpace ships, and how that app wears one. Both come from the exporters, so a plugin
 * never works out a color or a format itself. `npm run plugin -- <app> <folder>` writes
 * them into a plugin's repository, whose checks write them again and compare.
 */
type Files = Record<string, string>;

/** The colors a plugin's own list draws a theme with. */
const listed = [
  "background",
  "surface",
  "hover",
  "foreground",
  "muted",
  "accent",
  "syntaxKeyword",
  "syntaxString",
  "syntaxNumber",
];

/** In the order the hub lists them. */
export const shippedThemes = (): Theme[] => [...presets, ...catalog.map(parseTheme)];

/**
 * Every theme on a line of its own. A half is its colors in the order of `colors`, all in
 * one text, six letters each. Its own themes come with their collections, by their IDs.
 */
export function themesFile(names: readonly string[], found?: Theme[]): string {
  const themes = found ?? shippedThemes();
  const half = (theme: Theme, mode: Appearance) => {
    if (!theme.modes[mode]) return undefined;
    const colors: Record<string, string> = resolve(theme, mode);
    return names.map((name) => colors[name].slice(1)).join("");
  };
  const lines = themes.map((theme) =>
    JSON.stringify({
      id: theme.id,
      name: theme.name,
      light: half(theme, "light"),
      dark: half(theme, "dark"),
    }),
  );
  const inside = collections(found ? [] : themes).map(({ name, themes }) =>
    JSON.stringify({ name, themes: themes.map(({ id }) => id) }),
  );
  return `{"colors":${JSON.stringify(names)},"collections":[\n${inside.join(",\n")}\n],"themes":[\n${lines.join(",\n")}\n]}\n`;
}

/** The colors a file made by `template` asks for. */
const asked = (text: string) => [
  ...new Set([...text.matchAll(/\{\{(?:light|dark)\.(\w+)/g)].map((found) => found[1])),
];

/** A color a template asks for: its name in the table, and what it is in a theme. */
type Place = { name: string; of: (colors: Record<string, string>) => string };

/**
 * Every theme as a table, for apps whose language has no JSON. The first line has the names
 * of the colors, and then those of the collections with `|` between them. Then it's a theme
 * each: its ID, its name, its light and dark half, how round it is if the app asks, and its
 * collections.
 */
export function themesTable(places: readonly Place[], hasRadius = false, found?: Theme[]): string {
  const themes = found ?? shippedThemes();
  // A tab or a new line would be another column or theme.
  const plain = (text: string) => text.replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, " ");
  const half = (theme: Theme, mode: Appearance) => {
    if (!theme.modes[mode]) return "";
    const colors: Record<string, string> = resolve(theme, mode);
    return places.map(({ of }) => of(colors).slice(1)).join("");
  };
  const all = collections(found ? [] : themes);
  const rows = themes.map((theme) =>
    [
      theme.id,
      plain(theme.name),
      half(theme, "light"),
      half(theme, "dark"),
      hasRadius ? theme.style.radius : "",
      all.filter((one) => one.themes.includes(theme)).map(({ name }) => name).join("|"),
    ].join("\t"),
  );
  const first = `${places.map(({ name }) => name).join(" ")}\t${all.map(({ name }) => name).join("|")}`;
  return [first, ...rows, ""].join("\n");
}

/**
 * An app's own theme file with a place for each color, and the table to fill it from. A
 * place is `{{accent}}`, six letters without the `#`, or `{{light.accent}}` in a file that
 * has both halves. `|words` after it means three numbers, and `{{mode}}` is light or dark.
 */
function carried(texts: Files, themes?: Theme[], table = "themes.tsv"): Files {
  const places = new Map<string, Place>(
    listed.map((name) => [name, { name, of: (colors) => colors[name] }]),
  );
  const place = (asked: string, how = ""): string => {
    const [first, second] = asked.split("+").map((part) => part.replace(/^(light|dark)\./, ""));
    const key = how === "on" ? `${asked}|on` : second ? `${first}+${second}` : first;
    if (!places.has(key)) {
      const [other, weight] = second?.split("*") ?? [];
      const of: Place["of"] =
        how === "on"
          ? (colors) => readableOn(colors[first])
          : second
            ? (colors) => mix(colors[first], colors[other], Number(weight))
            : (colors) => colors[first];
      const name = how === "on" ? `on_${first}` : second ? key.replaceAll(/\W+/g, "_") : first;
      places.set(key, { name, of });
    }
    return places.get(key)!.name;
  };
  const files = Object.entries(texts).map(([path, text]) => {
    const halves = new Set([...text.matchAll(/\{\{(light|dark)\./g)].map((found) => found[1]));
    const filled = text.replace(
      /\{\{((light|dark)\.[^}|]+)(?:\|(\w+))?\}\}/g,
      (_, asked: string, mode: string, how?: string) => {
        const half = halves.size > 1 ? `${mode}.` : "";
        const name = place(asked.replaceAll(/\b(light|dark)\./g, ""), how);
        if (how && !["on", "bare", "words"].includes(how)) throw new Error(`${path} asks for ${how}`);
        return `${how === "bare" || how === "words" ? "" : "#"}{{${half}${name}${how === "words" ? "|words" : ""}}}`;
      },
    );
    // Whose it is isn't in the table, and it always has the same name in the app.
    const plain = filled
      .replace(/ by \{\{author\}\}/, "")
      .replace(/^author = .*\n/m, "")
      .replaceAll(/\{\{name\|\w+\}\}/g, "{{name}}")
      .replaceAll("{{name}} dark", "{{name}} {{mode}}")
      .replace('"base": "dark"', '"base": "{{mode}}"')
      .replaceAll(/\{\{slug\}\}(-dark)?/g, "themespace");
    return [path, plain];
  });
  return { ...Object.fromEntries(files), [table]: themesTable([...places.values()], files.some(([, text]) => text.includes("{{radius")), themes) };
}
/** One of an app's files, for one half or both. */
const fileOf = (app: string, half: "system" | "dark", at = 0): string => {
  if (Object.hasOwn(ownTemplates, app)) return ownTemplates[app as keyof typeof ownTemplates][half][at][1];
  if (!(templateTargets as readonly string[]).includes(app) && !["bat", "tmux", "wezterm"].includes(app)) throw new Error(app);
  return template(app, half === "dark" ? ["dark"] : ["light", "dark"])[at][1];
};

const apps: Record<string, (themes?: Theme[]) => Files> = {
  neovim(themes) {
    const [[, text]] = template("neovim", ["dark"]);
    // The plugin says what it's called, and Neovim whether it's light or dark.
    const lines = text
      .split("\n")
      .filter((line) => line && !/^vim\.(o\.background|g\.colors_name)\b/.test(line))
      .map((line) => `  ${line.replace(/"\{\{dark\.(\w+)\}\}"/g, "c.$1")}\n`);
    return {
      "lua/themespace/highlights.lua": `-- Written by ThemeSpace's core. See core.txt.\nreturn function(c)\n${lines.join("")}end\n`,
      "lua/themespace/themes.json": themesFile([...new Set([...listed, ...asked(text)])], themes),
    };
  },
  claude: (themes) => carried({ "theme.json": fileOf("claude", "dark") }, themes),
  kitty: (themes) => carried({ "theme.conf": fileOf("kitty", "dark") }, themes),
  lazygit: (themes) => carried({ "theme.yml": fileOf("lazygit", "dark") }, themes),
  micro: (themes) => carried({ "theme.micro": fileOf("micro", "dark") }, themes),
  obsidian: (themes) => carried({ "theme.css": fileOf("obsidian", "system", 1) }, themes),
  opencode: (themes) => carried({ "theme.json": fileOf("opencode", "system") }, themes),
  rofi: (themes) => carried({ "theme.rasi": fileOf("rofi", "dark") }, themes),
  sublime: (themes) => carried({ "theme.sublime-color-scheme": fileOf("sublime", "dark") }, themes),
  tmux: (themes) => carried({ "theme.conf": fileOf("tmux", "dark") }, themes),
  vim: (themes) => carried({ "theme.vim": fileOf("vim", "system") }, themes),
  wezterm: (themes) => carried({ "theme.toml": fileOf("wezterm", "dark") }, themes),
  yazi: (themes) => carried({ "assets/flavor.toml": fileOf("yazi", "dark"), "assets/tmtheme.xml": fileOf("bat", "dark") }, themes, "assets/themes.tsv"),
  zellij: (themes) => carried({ "theme.kdl": fileOf("zellij", "dark") }, themes),
};

export const pluginApps = Object.keys(apps);
/** An app's plugin, with every theme ThemeSpace ships or with these. */
export function pluginFiles(app: string, themes?: Theme[]): Files {
  if (!Object.hasOwn(apps, app)) throw new Error(`There's no plugin for ${app}. There is for ${pluginApps.join(", ")}.`);
  return apps[app](themes);
}
/** Only its file of themes, to send a plugin the ones it doesn't carry. */
export const pluginThemes = (app: string, themes: Theme[]): string =>
  Object.entries(pluginFiles(app, themes)).find(([path]) => /themes\.(json|tsv)$/.test(path))![1];
