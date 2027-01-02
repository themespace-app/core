import { claude, micro, opencodeFile, vim, yazi, type Ink } from "./app-files.js";
import type { Appearance } from "./theme.js";

/**
 * Files with a place for each color, written as `app-templates.ts` says. The hub and the
 * plugins fill them.
 */
const inside = (place: string) => place.slice(2, -2);

/** Every color's place, for a theme that's light or dark. */
const inkFor = (mode: Appearance): Ink => ({
  c: new Proxy({}, { get: (_, name) => `{{${mode}.${String(name)}}}` }),
  mix: (a, b, weight) => `{{${inside(a)}+${inside(b)}*${weight}}}`,
  readable: (on) => `{{${inside(on)}|on}}`,
});

type Files = [path: string, text: string][];
const each = (path: (mode: Appearance) => string, text: (mode: Appearance) => string) => ({
  system: [[path("light"), text("light")], [path("dark"), text("dark")]] as Files,
  light: [[path("light"), text("light")]] as Files,
  dark: [[path("dark"), text("dark")]] as Files,
});
const one = (path: string, text: (light: Appearance, dark: Appearance) => string) => ({
  system: [[path, text("light", "dark")]] as Files,
  light: [[path, text("light", "light")]] as Files,
  dark: [[path, text("dark", "dark")]] as Files,
});

/** By app, then by which appearances it's for, as `appTemplates` has them. */
export const ownTemplates = {
  claude: each(() => "themespace.json", (mode) => claude("{{name|json}}", mode, inkFor(mode))),
  micro: each(() => "{{slug}}.micro", (mode) => micro("{{name}}", inkFor(mode))),
  opencode: one("{{slug}}.json", (light, dark) => opencodeFile(inkFor(light), inkFor(dark))),
  vim: one("themespace.vim", (light, dark) => vim("{{name}}", "themespace", inkFor(light), inkFor(dark))),
  yazi: each((mode) => `{{slug}}-${mode}.yazi/flavor.toml`, (mode) => yazi(inkFor(mode))),
};
