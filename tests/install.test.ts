import assert from "node:assert/strict";
import test from "node:test";
import { generateTarget } from "../lib/exporters";
import { installSteps } from "../lib/install";
import { targets } from "../lib/targets";
import { presets, type Theme } from "../lib/theme";

const both = presets.find(({ id }) => id === "tokyo-night")!;
const dark: Theme = {
  ...both,
  defaultAppearance: "dark",
  modes: { dark: both.modes.dark },
};

for (const [kind, theme] of Object.entries({ both, dark }))
  for (const { id } of targets)
    test(`the steps for ${id} are short and true, for a theme with ${kind}`, () => {
      const steps = installSteps(id, theme),
        said = steps
          .map(({ text, code }) => `${text}\n${code ?? ""}`)
          .join("\n");
      assert.ok(steps.length >= 2);
      for (const { text, code } of steps) {
        const seen = text.replace(/[`*[\]]/g, "");
        assert.ok(seen.length <= 92, `${seen.length}: ${seen}`);
        // One thing to do is a line, not a sentence.
        assert.ok(!text.endsWith(":"), text);
        if (!text.includes(". ") && !text.includes("? "))
          assert.ok(!text.endsWith("."), text);
        assert.equal((text.match(/`/g) ?? []).length % 2, 0, text);
      }
      assert.ok(!/undefined|<[a-z ]+>/.test(said.replace("<html", "")), said);
      // Every name made from the theme is one of its files, or inside one.
      const files = generateTarget(theme, id).filter(
        ({ path }) => path !== "README.md",
      );
      const known = files
        .map(({ path, content }) => `${path}\n${content}`)
        .join("\n");
      for (const name of said.match(
        /tokyo[-_]night(?:[-_](?:light|dark))?(?:\.\w+)?/gi,
      ) ?? [])
        assert.ok(
          known.includes(name) || id === "obsidian" || id === "spicetify",
          name,
        );
      for (const name of said.match(/Tokyo Night (?:light|dark)/g) ?? [])
        assert.ok(known.includes(name), name);
      if (kind === "dark") assert.ok(!said.includes("both files"), said);
    });

test("steps that name a dark file say what to do for light", () => {
  for (const id of ["kate", "zsh-syntax-highlighting", "alacritty"])
    assert.match(
      installSteps(id, both).at(-1)!.text,
      /^For (light|dark), use `\1` instead of/,
      id,
    );
});
