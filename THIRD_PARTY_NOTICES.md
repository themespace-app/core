# Third-party notices

The typefaces in `typefaces/` (also bundled in ThemeSpace Companion) are
unmodified Latin subsets from Fontsource, pinned in `scripts/font-sources.json`.
Each family keeps its own license, SIL OFL 1.1, Apache 2.0, or UFL 1.0, in
`typefaces/licenses/`.

## Tinted Theming schemes

`data/catalog.json` holds 425 themes made from the Base16 and Base24 schemes of
the Tinted Theming collection, commit
`6f92e2d42f1ecff784a7a7b2e1dc9da00a97b8b6`. `scripts/catalog.ts` does the
conversion and may move a text colour so it stays readable. Each theme keeps its
author. The MIT license is in `data/catalog-LICENSE`.

Source: https://github.com/tinted-theming/schemes

Where a scheme differs from the theme it copies, `data/originals.json` has the theme's own
colour, mostly its text. `scripts/originals.ts` finds them in iTerm2-Color-Schemes, commit
`76947939522a9f595f907b032e9afc0f9ccdd3d1`, MIT, in `data/originals-LICENSE`. A few were
checked by hand against the theme's own project and are listed in that script.

Source: https://github.com/mbadolato/iTerm2-Color-Schemes

## Other free themes

`data/free-themes.json` holds 215 themes from the other projects in `data/collections.json`,
read from their own files at the commits listed there. Each is MIT or Apache 2.0, with the full texts in
`data/free-themes-LICENSES`. `scripts/catalog.ts` adds them to `data/catalog.json`, and may
move text, quiet text and panel colors so they stay readable.
