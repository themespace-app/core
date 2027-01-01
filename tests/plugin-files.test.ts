import assert from "node:assert/strict";
import { collections } from "../lib/collections";
import { test } from "node:test";
import { generateTarget } from "../lib/exporters";
import { mix, readableOn, resolve, rgb, slugify } from "../lib/theme";
import { ownTemplates } from "../lib/own-templates";
import { pluginApps, pluginFiles, pluginThemes, shippedThemes } from "../lib/plugin-files";

type Carried = { colors: string[]; collections: { name: string; themes: string[] }[]; themes: { id: string; light?: string; dark?: string }[] };

test("the Neovim plugin wears every theme as the website's file does", () => {
  const files = pluginFiles("neovim");
  const { colors, collections, themes }: Carried = JSON.parse(files["lua/themespace/themes.json"]);
  const highlights = files["lua/themespace/highlights.lua"].split("\n").slice(2, -2);
  const all = shippedThemes();
  assert.deepEqual(themes.map((t) => t.id), all.map((t) => t.id));
  assert.equal(new Set(themes.map((t) => t.id)).size, themes.length);
  assert.ok(collections.find(({ name }) => name === "Classics")!.themes.includes("nord"));
  assert.ok(collections.every(({ themes: inside }) => inside.every((id) => all.some((t) => t.id === id))));
  for (const [i, theme] of all.entries())
    for (const mode of ["light", "dark"] as const) {
      const half = themes[i][mode];
      assert.equal(!!half, !!theme.modes[mode], `${theme.id} ${mode}`);
      if (!half) continue;
      const color = (name: string) => `"#${half.slice(colors.indexOf(name) * 6).slice(0, 6)}"`;
      const ours = highlights.map((line) => line.trim().replace(/\bc\.(\w+)/g, (_, name) => color(name)));
      const file = generateTarget(theme, "neovim").find((f) => f.path.endsWith(`-${mode}.lua`))!;
      const theirs = file.content.trim().split("\n").filter((line) => !/^vim\.(o\.background|g\.colors_name)\b/.test(line));
      assert.deepEqual(ours, theirs, `${theme.id} ${mode}`);
    }
});

/** As a plugin does it: with the row of its table, and nothing else. */
function fill(text: string, table: string, id: string, mode: "light" | "dark") {
  const [first, ...rows] = table.trimEnd().split("\n");
  const names = first.split("\t")[0].split(" ");
  const [, name, light, dark, radius] = rows.map((row) => row.split("\t")).find((row) => row[0] === id)!;
  const halves = { light: light || dark, dark: dark || light };
  return text.replace(/\{\{(?:(light|dark)\.)?(\w+)(?:\*([\d.]+))?(\|words)?\}\}/g, (_, half, what, times, words) => {
    if (what === "name") return name;
    if (what === "mode") return mode;
    if (what === "radius") return String(Number(radius) * Number(times ?? 1));
    const at = names.indexOf(what) * 6;
    assert.ok(at >= 0, what);
    const color = halves[(half ?? mode) as "light" | "dark"].slice(at, at + 6);
    return words ? rgb(`#${color}`).join(" ") : color;
  });
}

test("every plugin's file is the app's own once it's filled", () => {
  const websites = { kitty: 0, lazygit: 0, rofi: 0, tmux: 0, wezterm: 0, zellij: 0, sublime: 0, obsidian: 1 };
  /** What the plugins leave out, or call the same for every theme. */
  const alike = (text: string, theme: { name: string; author: string }, slug: string) =>
    text
      .replaceAll(slug, "themespace")
      .replace(` by ${theme.author}`, "")
      .replace(/^author = .*\n/m, "")
      .split("\n")
      .filter((line) => !line.includes("Generated with"));
  for (const app of pluginApps.filter((app) => app !== "neovim")) {
    const files = pluginFiles(app);
    const table = Object.entries(files).find(([path]) => path.endsWith("themes.tsv"))![1];
    const texts = Object.entries(files).filter(([path]) => !path.endsWith("themes.tsv"));
    for (const theme of shippedThemes())
      for (const mode of ["light", "dark"] as const) {
        if (!theme.modes[mode]) continue;
        const both = texts[0][1].includes("{{light.");
        if (both && (mode === "light" || !theme.modes.light)) continue;
        const made = fill(texts[0][1], table, theme.id, mode);
        assert.ok(!made.includes("{{"), app);
        let theirs: string;
        if (app in websites) {
          const all = generateTarget(theme, app).filter((file) => file.path !== "README.md");
          const at = both ? websites[app as keyof typeof websites] : all.findIndex((f) => f.path.includes(`-${mode}.`));
          theirs = all[at].content;
        } else {
          const own = ownTemplates[app as keyof typeof ownTemplates];
          const colors = { light: resolve(theme, theme.modes.light ? "light" : mode), dark: resolve(theme, theme.modes.dark ? "dark" : mode) };
          theirs = (both ? own.system : own[mode])[0][1].replace(/\{\{(name)(?:\|\w+)?\}\}|\{\{(light|dark)\.([^}|]+)(\|on)?\}\}/g, (_, name, half: "light" | "dark", what: string, on) => {
            if (name) return theme.name;
            const c = colors[half] as Record<string, string>;
            const [a, rest] = what.split("+");
            const [b, much] = rest?.replace(/^(light|dark)\./, "").split("*") ?? [];
            const color = rest ? mix(c[a], c[b], Number(much)) : c[a];
            return on ? readableOn(color) : color;
          });
        }
        const [ours, them] = [made, theirs].map((text) => alike(text, theme, `${slugify(theme.name)}-${mode}`));
        assert.deepEqual(ours, them, `${app} ${theme.id} ${mode}`);
      }
  }
});

test("themes a plugin finds online come as its own do, and a name can't make a row", () => {
  const [nord, other] = [{ ...shippedThemes().find((t) => t.id === "nord")!, id: "K7M2QX9A" }, shippedThemes()[3]];
  for (const app of pluginApps) {
    const table = pluginThemes(app, [{ ...nord, name: "A\tb\nc\u2028d" }, other]);
    if (app === "neovim") {
      const { colors, themes } = JSON.parse(table);
      assert.deepEqual([themes.length, themes[0].id, themes[0].dark.length], [2, "K7M2QX9A", colors.length * 6]);
      continue;
    }
    const all = Object.entries(pluginFiles(app)).find(([path]) => path.endsWith("themes.tsv"))![1].split("\n");
    const [names, first, second, end] = table.split("\n");
    // Collections are only of what a plugin carries.
    const alone = (row: string) => row.slice(0, row.lastIndexOf("\t"));
    assert.equal(names, `${alone(all[0])}\t`, app);
    assert.equal(end, "", app);
    assert.ok(all.some((row) => alone(row) === alone(second)), app);
    const own = all.find((row) => row.startsWith("nord\t"))!.split("\t").slice(2, -1);
    assert.deepEqual(first.split("\t"), ["K7M2QX9A", "A b c d", ...own, ""], app);
  }
});

test("a plugin's table has what the hub's list has", () => {
  const rows = pluginFiles("kitty")["themes.tsv"].trimEnd().split("\n").map((row) => row.split("\t"));
  const [first, ...themes] = rows;
  assert.equal(first.length, 2);
  assert.ok(themes.every((row) => row.length === 6));
  const names = first[1].split("|");
  const of = (name: string) => themes.filter((row) => row[5].split("|").includes(name)).map((row) => row[0]);
  for (const { name, themes } of collections(shippedThemes()))
    assert.deepEqual(of(name).sort(), themes.map(({ id }) => id).sort(), name);
  assert.deepEqual(names, collections(shippedThemes()).map(({ name }) => name));
  // A name for a color says what it's made from, so a table from another day fits too.
  for (const app of pluginApps.filter((app) => app !== "neovim")) {
    const table = Object.entries(pluginFiles(app)).find(([path]) => path.endsWith("themes.tsv"))![1];
    assert.ok(!/\bmix\d/.test(table.split("\n")[0]), app);
  }
});
