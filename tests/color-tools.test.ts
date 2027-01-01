import assert from "node:assert/strict";
import { test } from "node:test";
import { contrast, luminance, presets, parseTheme, resolve } from "../lib/theme";
import {
  decodeThemeShare,
  deriveCounterpartMode,
  encodeThemeShare,
  adjustPalette,
  hexToHsl,
  transformPalette,
  type PaletteTransform,
} from "../lib/color-tools";
import { auditContrast, fixContrast } from "../lib/accessibility";

test("fixContrast repairs low-contrast palettes so every WCAG AA check passes", () => {
  const broken = structuredClone(presets[0]);
  broken.modes.dark = {
    background: "#1c1f26",
    surface: "#22262e",
    foreground: "#3a3f4b",
    muted: "#2c303a",
    accent: "#2e3c5c",
    success: "#28402e",
    warning: "#483a22",
    error: "#4a2428",
    overrides: {},
  };
  const before = auditContrast(broken, "dark");
  assert.ok(before.some((c) => !c.pass));

  const fixed = parseTheme(fixContrast(broken, "dark"));
  const after = auditContrast(fixed, "dark");
  for (const item of after)
    assert.ok(item.pass, `${item.label} failed (${item.ratio.toFixed(2)}:1)`);
});

test("deriveCounterpartMode creates a readable counterpart appearance", () => {
  const darkOnly = structuredClone(presets[0]);
  delete darkOnly.modes.light;
  const both = parseTheme(deriveCounterpartMode(darkOnly, "dark"));
  assert.ok(both.modes.light);
  const checks = auditContrast(both, "light");
  for (const item of checks)
    assert.ok(item.pass, `derived light ${item.label} failed (${item.ratio.toFixed(2)}:1)`);

  const lightOnly = structuredClone(presets[1]);
  lightOnly.defaultAppearance = "light";
  delete lightOnly.modes.dark;
  const both2 = parseTheme(deriveCounterpartMode(lightOnly, "light"));
  assert.ok(both2.modes.dark);
  for (const item of auditContrast(both2, "dark"))
    assert.ok(item.pass, `derived dark ${item.label} failed (${item.ratio.toFixed(2)}:1)`);
});

test("palette transforms produce valid themes and preserve readability", () => {
  const base = structuredClone(presets[0]);
  for (const kind of [
    "warmer",
    "cooler",
    "vivid",
    "muted",
    "hue-plus",
    "hue-minus",
  ] as PaletteTransform[]) {
    const next = parseTheme(transformPalette(base, "dark", kind));
    assert.notEqual(
      resolve(next, "dark").accent,
      resolve(base, "dark").accent,
      kind,
    );
    const fgCheck = auditContrast(next, "dark").find((c) => c.id === "foreground")!;
    assert.ok(fgCheck.pass, `${kind} kept foreground contrast`);
  }
});

test("adjusting a side moves its colors and keeps it readable", () => {
  const still = {
    warmth: 0,
    hue: 0,
    vividness: 0,
    brightness: 0,
    contrast: 0,
  };
  for (const theme of presets)
    for (const mode of ["light", "dark"] as const) {
      const palette = theme.modes[mode];
      if (!palette) continue;
      assert.equal(adjustPalette(palette, still), palette);
      const text = ({ foreground, background }: typeof palette) =>
        contrast(foreground, background);
      for (const key of Object.keys(still) as (keyof typeof still)[])
        for (const value of [-100, -35, 35, 100]) {
          const next = adjustPalette(palette, { ...still, [key]: value }),
            said = `${theme.id} ${mode} ${key} ${value}`;
          parseTheme({ ...theme, modes: { ...theme.modes, [mode]: next } });
          // Vesper is grays and full colors: nothing there gets stronger.
          if (key !== "vividness" || value < 0)
            assert.notDeepEqual(next, palette, said);
          assert.ok(text(next) >= Math.min(4.49, text(palette)), said);
          assert.deepEqual(
            Object.keys(next.overrides),
            Object.keys(palette.overrides),
          );
        }
      const lum = (value: number) =>
        luminance(
          adjustPalette(palette, { ...still, brightness: value }).background,
        );
      assert.ok(lum(-60) <= lum(0) && lum(0) <= lum(60), theme.id);
      assert.ok(lum(-60) < lum(60), theme.id);
      // A theme's red stays red.
      const turned = adjustPalette(palette, { ...still, hue: 100 });
      const far = Math.abs(hexToHsl(turned.error)[0] - hexToHsl(palette.error)[0]);
      assert.ok(Math.min(far, 360 - far) < 6, theme.id);
    }
});

test("shareable URL encoding round-trips themes and rejects malformed payloads", () => {
  const original = structuredClone(presets[1]);
  original.name = "Café Dusk 🌙";
  const token = encodeThemeShare(original);
  assert.ok(/^[A-Za-z0-9_-]+$/.test(token));
  const decoded = decodeThemeShare(token);
  assert.equal(decoded.name, original.name);
  assert.deepEqual(decoded.modes, original.modes);
  assert.throws(() => decodeThemeShare(""), /invalid/);
  assert.throws(() => decodeThemeShare("!!!not-valid-base64!!!"));
  assert.throws(() => decodeThemeShare("a".repeat(40_000)), /too large/);
});
