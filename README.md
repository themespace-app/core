<a href="https://themespace.app"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/core-dark.svg"><img src="docs/readme/core-light.svg" width="100%" alt="ThemeSpace core: theme panels for React, egui and GPUI"></picture></a>

<p>
  <a href="LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/license-dark.svg"><img src="docs/readme/license-light.svg" height="22" alt="license: MIT"></picture></a>
  <a href="https://themespace.app/explore"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/themes-dark.svg"><img src="docs/readme/themes-light.svg" height="22" alt="themes: 661"></picture></a>
  <a href="lib/targets.ts"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/readme/exports-dark.svg"><img src="docs/readme/exports-light.svg" height="22" alt="export formats: 155"></picture></a>
</p>

Let people pick a theme in your app. The panel comes with hundreds of themes, works
offline, and takes any theme made on [ThemeSpace](https://themespace.app).

| For | Use |
| --- | --- |
| React, Next.js, Remix, Astro, Gatsby… | [`@themespace/react`](js/) |
| Vue, Nuxt | [`@themespace/vue`](frameworks/vue/) |
| Svelte, SvelteKit | [`@themespace/svelte`](frameworks/svelte/) |
| Angular | [`@themespace/angular`](frameworks/angular/) |
| Solid, SolidStart | [`@themespace/solid`](frameworks/solid/) |
| Any other web page | [`@themespace/web`](frameworks/web/) |
| The hub, in an Electron app | [`@themespace/electron`](frameworks/electron/) |
| The hub, in a Tauri app | [`tauri-plugin-themespace`](rust/tauri-plugin-themespace/) |
| egui | [`themespace-egui`](rust/themespace-egui/) |
| GPUI | [`themespace-gpui`](rust/themespace-gpui/) |
| Any Rust app, with your own UI | [`themespace`](rust/themespace/) |

## Add it

Nothing is on npm or crates.io yet. Cargo can use this repository directly:

```toml
themespace-egui = { git = "https://github.com/themespace-app/core", rev = "<commit>" }
```

For the web packages, build them here first. [What they've been tried in](docs/frameworks.md).

## What's here

| Folder | What it is |
| --- | --- |
| [lib](lib/) | The theme format, its colors, and the files it makes for each app |
| [data](https://github.com/themespace-app/themes) | The themes, and the codes that must keep working. A submodule, the `themes` repository |
| [typefaces](https://github.com/themespace-app/fonts) | The fonts a theme can name, with their licenses. A submodule, the `fonts` repository |
| [js](js/) | The React panel, which every web package draws |
| [frameworks](frameworks/) | The panel for other frameworks, and the apps it's tried in |
| [rust](rust/) | The Rust libraries |

`lib/theme.ts` owns the [theme format](docs/theme-format.md). The Rust libraries follow it: `npm run rust:fixtures`
writes the themes they ship and the answers their tests must match.

The few themes shown first are in `lib/theme.ts`; the rest are in `data`. To change a theme or a font, commit
and push in that repository first, then move the submodule here.

## Working on it

You need Node 22.13 or newer (24.15 for the panel in other frameworks), and Rust.

```sh
git submodule update --init
npm ci && npm run check
cd js && npm ci && npm run check
bash frameworks/build.sh check && node frameworks/check.mjs next-16-app
cd rust && cargo test --workspace --all-features
cd rust/themespace-gpui && cargo test --features online,inspect
```

## License

[MIT](LICENSE). Typefaces and themes from others keep their own licenses: see
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
