# @themespace/solid

ThemeSpace's theme panel for Solid 1.9 and 2, and SolidStart.

Not on npm yet. Build `../web` first, then this with `npm ci && npm run build`.

```tsx
import { AppearancePanel, ThemeSpaceProvider } from "@themespace/solid";
import "@themespace/solid/styles.css";

<ThemeSpaceProvider>
  <App />
</ThemeSpaceProvider>;

// In your settings page:
<AppearancePanel />;
```

Put the provider around the whole app, so the theme is on every page and the editor stays
open while the person changes pages. It takes the same options as the React provider, and
the panel takes the same props.

`useThemeSpace()` reads and changes the person's choice:

```tsx
const { settings, appearance, setSettings } = useThemeSpace();

<p>{appearance()}</p>; // "light" or "dark"
setSettings({ ...settings(), mode: "dark" });
```

The package comes as JSX, which your app's own Solid plugin compiles for the browser and the
server. With Vite there's nothing to set up.

## When a server draws the pages

Put `themeScript()` in `<head>`, so the saved theme is there before the page is. In
SolidStart that's in `src/entry-server.tsx`:

```tsx
import { themeScript } from "@themespace/solid/core";

<head>
  <script innerHTML={themeScript()} />
  {assets}
</head>
```

In Solid 2 with `solid({ start: true, ssr: true })`, it's the same line in
`src/Document.tsx`, before `<HydrationScript />`. If you give the provider a `storageKey`,
give `themeScript` the same one.

## More

Choosing the themes and going online work as in [`@themespace/react`](../../js/README.md);
`@themespace/solid/core` has the same functions as `@themespace/react/core`.
[How the framework packages fit together](../../docs/frameworks.md).

Include `dist/THIRD_PARTY_NOTICES.md` with your app.
