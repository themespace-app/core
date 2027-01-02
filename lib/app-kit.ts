import type { Ink } from "./app-files.js";
import type { Steps, StepNames } from "./install.js";
import type { Category, Target } from "./targets.js";
import { rgb, type Appearance } from "./theme.js";

/** What a theme's file is called, and what it can say about itself. */
export type Named = {
  /** `tokyo-night`, or `tokyo-night-dark` for a file of one side. */
  id: string;
  /** On one line. */
  name: string;
  mode: Appearance;
  /** The theme for code that several apps read. */
  code: () => string;
};
export type Files = [path: string, text: string][];
/** All there is to know about one app, in one place. */
export type App = {
  id: string;
  name: string;
  category: Category;
  format: string;
  method?: Target["method"];
  docs: string;
  summary: string;
  color: string;
  limitation?: string;
  steps: (names: StepNames) => Steps;
} & (
  | { each: (ink: Ink, named: Named) => Files }
  /** One file for light and dark. A theme with one of them has that one twice. */
  | { once: (light: Ink, dark: Ink, named: Named) => Files }
);

export const lines = (all: string[]) => all.join("\n") + "\n";
export const pairs = (all: Record<string, string>, line: (key: string, value: string) => string) =>
  lines(Object.entries(all).map(([key, value]) => line(key, value)));
export const said = (name: string) => `${name}, from ThemeSpace`;
/** See-through, `alpha` from 0 to 1. */
export const clear = (color: string, alpha: number) =>
  color + Math.round(alpha * 255).toString(16).padStart(2, "0");
/** The nearest of the 240 colors that are the same in every terminal. */
export const of256 = (color: string) => {
  const steps = [0, 95, 135, 175, 215, 255];
  const want = rgb(color);
  const cube = want.map((one) =>
    steps.reduce((best, step, i) => (Math.abs(step - one) < Math.abs(steps[best] - one) ? i : best), 0),
  );
  const gray = Math.min(23, Math.max(0, Math.round((want[0] + want[1] + want[2] - 24) / 30)));
  const off = (from: number[]) => from.reduce((sum, one, i) => sum + (one - want[i]) ** 2, 0);
  return off(cube.map((i) => steps[i])) <= off([0, 0, 0].map(() => 8 + gray * 10))
    ? 16 + cube[0] * 36 + cube[1] * 6 + cube[2]
    : 232 + gray;
};
export const ansi = (c: Ink["c"]) => Array.from({ length: 16 }, (_, i) => c[`ansi${i}`]);

/** What's left of a name where quotes and brackets mean something. */
export const plain = (name: string) => name.replace(/[^\p{L}\p{N} ._+-]/gu, "").replace(/ +/g, " ").trim() || "ThemeSpace";
/** A name a file can have on every system. */
export const filename = (name: string) => name.replace(/[/\\:*?"<>|]/g, "");
export const escaped = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
export const quoted = (text: string) => `"${text}"`;
export const data = (all: object) => JSON.stringify(all, null, 2) + "\n";
