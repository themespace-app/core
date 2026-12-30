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
