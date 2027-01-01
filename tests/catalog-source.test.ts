import assert from "node:assert/strict";
import { test } from "node:test";
import catalog from "../data/catalog.json";
import sources from "../data/collections.json";
import free from "../data/free-themes.json";
import starters from "../data/starters.json";
import { catalogFrom, freeThemes, type FreeTheme } from "../lib/catalog-source";
import { contrast, parseTheme, presets, rgb } from "../lib/theme";

/** A dark scheme with the text and panel some converted terminal schemes have. */
const scheme = (text: string, panel: string) => ({
  slug: "fog",
  name: "Fog",
  author: "Ada",
  variant: "dark" as const,
  palette: Object.fromEntries(
    [
      "1e1e3f",
      panel,
      "303050",
      "505070",
      "9090a0",
      text,
      "e0e0e0",
      "ffc800",
      "ff5555",
      "ffaa55",
      "ffee55",
      "55ff55",
      "55ffff",
      "5555ff",
      "ff55ff",
      "aa5500",
    ].map((color, i) => [`base0${i.toString(16).toUpperCase()}`, color]),
  ),
});
const dark = (...of: Parameters<typeof catalogFrom>) =>
  catalogFrom(...of).themes[0].modes.dark!;

test("text that's too faint becomes a lighter shade of itself, not another color", () => {
  const { foreground, background } = dark([scheme("695d47", "2a2a4a")]);
  assert.ok(contrast(foreground, background) >= 4.5);
  const [r, g, b] = [1, 3, 5].map((i) =>
    parseInt(foreground.slice(i, i + 2), 16),
  );
  assert.ok(r > g && g > b && r - b < 40, foreground);
});

test("a terminal's green isn't used as a panel", () => {
  const { surface, background } = dark([scheme("e0e0e0", "43d426")]);
  assert.ok(contrast(surface, background) < 1.5, surface);
  assert.equal(dark([scheme("e0e0e0", "2a2a4a")]).surface, "#2a2a4a");
});

test("a theme has its own text color where the scheme has it wrong", () => {
  const found = dark([scheme("a8a8a8", "2a2a4a")], {
    fog: { base05: "#00ff00" },
  });
  assert.equal(found.foreground, "#00ff00");
});

test("the themes people know have their own colors", () => {
  const of = (id: string) => catalog.find((theme) => theme.id === id)!.modes;
  assert.equal(of("homebrew").dark!.foreground, "#00ff00");
  assert.equal(of("cobalt2").dark!.foreground, "#ffffff");
  assert.equal(of("tokyo-night-moon").dark!.foreground, "#c8d3f5");
  assert.equal(of("github-dark-dimmed").dark!.background, "#212830");
  assert.equal(of("horizon-terminal").dark!.foreground, "#d5d8da");
  const { background, surface, accent } = of("material").dark!;
  assert.deepEqual(
    [background, surface, accent],
    ["#263238", "#2e3c43", "#82aaff"],
  );
});

const far = (a: string, b: string) =>
  Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));

test("a free theme keeps the colors its project gives it", () => {
  const all = free as unknown as FreeTheme[];
  const { themes, left } = freeThemes(all);
  assert.deepEqual(left, ["Morph (light)", "Spearmint (light)"]);
  for (const theme of themes) {
    const own = all.find(
      (t) => t.name === theme.name && theme.description.includes(t.from),
    )!;
    for (const [mode, palette] of Object.entries(theme.modes)) {
      const colors = own.modes[mode as "dark"]!;
      for (const [role, color] of Object.entries(colors)) {
        if (role === "ansi")
          (color as string[]).forEach((c, i) =>
            assert.equal(palette.overrides[`ansi${i}`], c),
          );
        // Quiet text and panels may move further, so they can be read.
        else if (role === "foreground")
          assert.ok(far(palette.foreground, color as string) < 36, theme.id);
        else if (role === "muted" || role === "surface") continue;
        else
          assert.equal(
            palette[role as "accent"] ?? palette.overrides[role],
            color,
            `${theme.id} ${role}`,
          );
      }
      assert.ok(contrast(palette.foreground, palette.background) >= 4.5);
    }
  }
});

test("a theme has its project's license, and every role even if its project hasn't", () => {
  const of = (id: string) => catalog.find((theme) => theme.id === id)!;
  assert.equal(of("tweakcn-graphite").license, "Apache-2.0");
  assert.equal(of("neomodern-moon").license, "Apache-2.0");
  assert.equal(of("daisyui").license, "MIT");
  for (const { id, modes } of catalog.filter((t) => t.license === "Apache-2.0"))
    for (const { success, warning, background } of Object.values(modes))
      for (const color of [success, warning])
        assert.ok(contrast(color, background) >= 4.5, id);
});

test("every theme in the catalog says which collection it's from", () => {
  for (const { id, description } of catalog)
    assert.ok(
      sources.some(({ name }) =>
        description.endsWith(`from the ${name} collection.`),
      ),
      id,
    );
  for (const { name, license, copyright, url, licenseUrl } of sources)
    assert.ok(license && copyright && url && licenseUrl, name);
});

test("the themes repository has the themes shown first as they are here", () => {
  assert.deepEqual(starters, presets.map(parseTheme));
});
