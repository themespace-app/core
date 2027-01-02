# @themespace/react

A theme panel for React apps. People pick a theme for light and for dark, adjust
text size, contrast and roundness, make their own themes, or import one as a
code, a link, JSON or a file. Hundreds of themes come with it, and it works offline.

Not on npm yet. Build it here with `npm ci && npm run build`.

```tsx
import { AppearancePanel, ThemeSpaceProvider } from "@themespace/react";
import "@themespace/react/styles.css";

<ThemeSpaceProvider>
  <App />
</ThemeSpaceProvider>;

// In your settings page:
<AppearancePanel />;
```

The provider puts the theme on `<html>` and remembers it in this browser.
`AppearancePanel` has a switch for each part, so an app can show only the
theme cards.

"Create theme" opens an editor in the corner that the provider keeps over every
page, so put the provider around the whole app. The app wears the theme while
it's being made, and nothing is saved until the person says so. In the editor,
**Inspect** finds a color by pointing at the app, or shows where one is used. It
reads elements and their styles, so it can't look inside images, canvases,
frames, shadow roots or `::before` content.

A theme pasted as JSON is worn at once, with a bar to keep it or go back. A code or link
shows the theme first. Nothing is saved until someone presses **Keep** or **Add**.

With `popup={false}` the editor and "Add a theme" take the panel's place instead.

## Choosing the themes

An app can offer its own list. People start with the first theme, and the panel's
first page shows the first six, or as many as `main` says:

```tsx
import { createCatalog, pick, themespace, tinted } from "@themespace/react/core";
import ours from "./themes.json";

const catalog = createCatalog([ours, pick("nord", "dracula"), tinted], { main: 4 });

<ThemeSpaceProvider catalog={catalog}>
```

`themespace` is ThemeSpace's own themes, `pick` takes some of those by code or ID, and
`tinted` is hundreds of free themes, which load only when someone looks for
more. A file comes from `themespace catalog`, or from "Export your themes" in the panel.
Without a catalogue, an app offers `themespace` and `tinted`.

In the Next.js App Router, put the catalogue and the provider in a file of their own
that starts with `"use client"`, and use that in `layout.tsx`. A catalogue holds
functions, which a server component can't pass on. The same goes for `onChange`.

## Wearing the theme

Style your app with the variables. An app made with shadcn/ui already does:
its names (`--background`, `--primary`, `--border`…) are set, with a `dark` class
for dark themes. ThemeSpace's own names start with `--ts-`, and include text
size, spacing and status colours.

A theme names its fonts but doesn't load them. Load the ones you want to offer;
the rest fall back to the computer's.

## No flash on load

Put `themeScript()` in `<head>`. It restores the last theme before the page is
drawn. It changes `<html>` before React arrives, so tell React to expect that:

```tsx
import { themeScript } from "@themespace/react/core";

<html suppressHydrationWarning>
  <head>
    <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
  </head>
```

If you give the provider a `storageKey`, give `themeScript` the same one.

## Keeping settings yourself

Pass `storageKey={null}`, with `initial` and `onChange`, to save them with a
person's account instead. They're plain JSON, the same JSON the Rust crates
save, so a web app and a desktop app can share them. Read saved ones back
with `readSettings` from `@themespace/react/core`, which never throws.

`@themespace/react/core` works without React, for a panel of your own.

The browser has the same tabs as every list of ThemeSpace themes: All, Favorites,
Mine, In use, Official, Community and Collections, with a choice of light or dark at
the end. Official is your catalogue, and Community what people publish. Stars and
the person's own themes are kept in the settings, so they work offline. A tab
that can't work in an app isn't there: Community needs `online`, and Collections a
theme of one of them in your catalogue.

## Going online

Nothing is requested unless you turn it on. Until then a theme comes in as a file or pasted
JSON, and the panel asks for no code or link, since it couldn't look one up:

```tsx
<AppearancePanel online />
```

This adds the Community collection, which is what people publish, codes and links from
ThemeSpace, and uploading. They ask
themespace.app, or the `server` you name, and only once someone uses them.

"Sign in to ThemeSpace" in the account button's menu shows a code, which the person
approves on themespace.app. It's the same on a website, in a desktop app, and in the
[Rust panels](../rust). They see `appName` when they approve it and in their account's
list of signed-in apps; without one, a website is called by its address. In a desktop app,
say how to open a page too:

```tsx
<AppearancePanel
  online
  appName="Notebook"
  openPage={(address) => shell.openExternal(address)}
/>
```

This keeps a token in `localStorage` until they sign out. It can read their saved themes,
fonts and name, but change nothing. Any script on your pages could read it, so don't turn
on `online` where you run scripts you don't trust.

## In a desktop app

An Electron or Tauri app can be part of ThemeSpace Hub, as apps with the
[Rust panels](../rust) are: the themes people make or add in it are in their other apps too, and
from the hub they can change its theme. A page can't reach other apps by itself, so the
program around it needs one line, from [`@themespace/electron`](../frameworks/electron) or
[`tauri-plugin-themespace`](../rust/tauri-plugin-themespace). The panel then has a row for the
hub, on until someone turns it off. In an Electron app it works on Linux so far.

To leave it out of your app:

```tsx
<ThemeSpaceProvider hub={false}>
```

Do that too if your panel has `library={false}` or `themes={false}`: the row to turn it off is
only there with both.

On a website there's no hub, and no row.

## Working on it

Theme rules live in [`lib`](../lib) and are bundled in. `npm run check` builds, then
checks types and runs the tests. `npm run look -- <folder>` uses the built panel in Chromium and
saves pictures. `npm run demo` serves it; add `?online` or `?popup=no`
to its address to see those. After changing what settings hold, run
`npm run fixture` and the Rust tests.

Most themes are schemes from
[Tinted Theming](https://github.com/tinted-theming/schemes) and a dozen other free
projects, named in `THIRD_PARTY_NOTICES.md`. The panel's look follows [T3 Code](https://github.com/pingdotgg/t3code)'s; both are MIT. The
icons are [Lucide](https://lucide.dev)'s.
Include `THIRD_PARTY_NOTICES.md` with your app.
