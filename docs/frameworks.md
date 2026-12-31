# The panel in every web framework

There is one web panel. Its source is `js/src`, and `@themespace/react` ships it as
React components. `@themespace/web` ships the same source with a small runtime inside,
so it needs no framework. The Vue, Svelte, Angular and Solid packages are thin: they
put `@themespace/web` into their framework's own component and state.

A change to how the panel looks or works is made once, in `js/src`. A wrapper never
draws any part of the panel, and never copies a theme rule.

## What `@themespace/web` offers

```ts
const space = createThemeSpace(options); // the same options as the React provider
space.store;                              // get, set, appearance, subscribe
const panel = space.panel(element, props); // the same props as AppearancePanel
panel.update(props);                      // replaces every prop
panel.destroy();
space.destroy();
```

- Creating a space puts the theme on `<html>` straight away. An app makes one, at
  startup, so its theme is on every page and not just the settings page.
- The theme editor belongs to the space, not to a panel, so it stays open while the
  person changes pages.
- `currentThemeSpace()` is the last one created, or a new one with the usual options.
- Everything in `@themespace/react/core` is exported too.
- `@themespace/web/element` defines `<themespace-panel>`, for pages without a framework.
- `@themespace/web/styles.css` is the panel's look.

## The hub in a desktop app

`js/src/core/hub.ts` asks, and `hub::Link::answer` in the Rust crate `themespace` answers, in
JSON. All it knows about sharing is there, so every app follows the same rules. Between them
is one function that takes a text and gives one back: `globalThis.themespaceHub`, which
`@themespace/electron` puts there, or the `ask` command of `tauri-plugin-themespace`. The store
looks for either when it starts. Without one the panel has no row for the hub.

One theme has to look the same in every app. On Wayland, Chromium says how its colors are meant
and a desktop such as GNOME converts them, which makes dark ones lighter than in other apps:
`#1c1e26` is shown as `#22232a`. So `connect` turns that part of Chromium off.

## What each wrapper offers

| | |
| --- | --- |
| `AppearancePanel` | A component taking the same props, with the same names |
| A way to set it up once | A plugin, provider or context, whichever is usual there. It takes the same options |
| `useThemeSpace()` (Angular: a service) | `settings`, `appearance` and `setSettings`, live in the framework's own kind of state |
| `./core` | Everything in `@themespace/react/core` |
| `./styles.css` | The panel's look |

## Rules

- Nothing touches `window`, `document` or `HTMLElement` when it's imported, so a server can import it.
- On a server, a wrapper draws an empty `<div class="tsp-host">`. The panel fills it once the
  page is running. The box keeps its height until then, so the page doesn't jump.
  `themeScript()` still puts the saved theme on before anything is drawn.
- No hydration warnings.
- Leaving the page removes the panel and its listeners.
- The framework is a peer dependency.

React Native has no page to draw on, so none of this runs there.

## What it's used in

Each of these is a small app in [`frameworks/apps`](../frameworks/apps). The check opens it in a
browser, picks a theme, goes through the tabs, searches, changes pages with the editor
open and loads it again, in development and as it's published.

| Package | Apps |
| --- | --- |
| `@themespace/react` | Next.js 12 to 16, Vite, React Router 8, Remix 2, TanStack Start, Astro 7, Gatsby 5, Docusaurus 3, Waku, webpack 5, Parcel 2, Rsbuild 2, Create React App 5, Preact, Electron |
| `@themespace/vue` | Vite, Nuxt 3 and 4, VitePress, Ionic |
| `@themespace/svelte` | Vite, SvelteKit 3 |
| `@themespace/angular` | Angular 20 and 22, with and without a server |
| `@themespace/solid` | Solid 1.9 and 2 with Vite, SolidStart |
| `@themespace/web` | Plain HTML, Lit, Alpine, htmx, Qwik, Ember, Eleventy with Turbo, Stencil, Tauri 2 |

```sh
node frameworks/check.mjs              # every app, which takes a while
node frameworks/check.mjs nuxt-4       # one of them
```

Build the packages first with `bash frameworks/build.sh`, and for Electron and Tauri
`frameworks/electron` with `npm run build`. Angular 22 needs
Node 24.15 or newer. Electron and Tauri also need Xvnc, and Tauri its driver.

Everything runs in Chromium, except Tauri's app, which is WebKitGTK. Safari, Firefox,
Windows and macOS haven't been tried.

## Where a page needs more

- **An island per part of the page (Astro):** the editor stays open only if the part with the
  provider stays too. [`astro-7`](../frameworks/apps/astro-7) keeps it with `transition:persist`.
- **Links that load a whole new page:** the editor closes with the old one.
- **A shadow root:** the page's styles don't reach in, so the component has to include
  `styles.css` itself. The page still needs it for the editor. [`lit`](../frameworks/apps/lit)
  does this.
- **A strict Content-Security-Policy:** the panel works with `script-src 'self'; style-src 'self'`.
  Serve `themeScript()` as a file or allow its hash, which depends on the `storageKey`. With
  `online`, allow `https://themespace.app` in `connect-src`.
- **A router that keeps old pages alive (Ionic):** leave the settings page with
  `router-direction="root"`, or its panel stays behind the next one.
