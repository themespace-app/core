import catalog from "../data/catalog.json";
import { template } from "./app-templates";
import { parseTheme, presets, resolve, type Appearance, type Theme } from "./theme.js";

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
 * one text, six letters each.
 */
export function themesFile(names: readonly string[], themes = shippedThemes()): string {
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
  return `{"colors":${JSON.stringify(names)},"themes":[\n${lines.join(",\n")}\n]}\n`;
}

/** The colors a file made by `template` asks for. */
const asked = (text: string) => [
  ...new Set([...text.matchAll(/\{\{(?:light|dark)\.(\w+)/g)].map((found) => found[1])),
];

const apps: Record<string, () => Files> = {
  neovim() {
    const [[, text]] = template("neovim", ["dark"]);
    // The plugin says what it's called, and Neovim whether it's light or dark.
    const lines = text
      .split("\n")
      .filter((line) => line && !/^vim\.(o\.background|g\.colors_name)\b/.test(line))
      .map((line) => `  ${line.replace(/"\{\{dark\.(\w+)\}\}"/g, "c.$1")}\n`);
    return {
      "lua/themespace/highlights.lua": `-- Written by ThemeSpace's core. See core.txt.\nreturn function(c)\n${lines.join("")}end\n`,
      "lua/themespace/themes.json": themesFile([...new Set([...listed, ...asked(text)])]),
    };
  },
};

export const pluginApps = Object.keys(apps);
export function pluginFiles(app: string): Files {
  if (!Object.hasOwn(apps, app)) throw new Error(`There's no plugin for ${app}. There is for ${pluginApps.join(", ")}.`);
  return apps[app]();
}
