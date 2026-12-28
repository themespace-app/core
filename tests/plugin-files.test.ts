import assert from "node:assert/strict";
import { test } from "node:test";
import { generateTarget } from "../lib/exporters";
import { pluginFiles, shippedThemes } from "../lib/plugin-files";

type Carried = { colors: string[]; themes: { id: string; light?: string; dark?: string }[] };

test("the Neovim plugin wears every theme as the website's file does", () => {
  const files = pluginFiles("neovim");
  const { colors, themes }: Carried = JSON.parse(files["lua/themespace/themes.json"]);
  const highlights = files["lua/themespace/highlights.lua"].split("\n").slice(2, -2);
  const all = shippedThemes();
  assert.deepEqual(themes.map((t) => t.id), all.map((t) => t.id));
  assert.equal(new Set(themes.map((t) => t.id)).size, themes.length);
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
