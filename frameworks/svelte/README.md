# @themespace/svelte

ThemeSpace's theme panel for Svelte 5 and SvelteKit. It's
[`@themespace/web`](../web/README.md) as a Svelte component, with everything it needs inside.

Not on npm yet. Build `frameworks/web` first, then this with `npm ci && npm run build`.

```ts
// main.ts
import { mount } from "svelte";
import "@themespace/svelte/styles.css";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
```

```svelte
<!-- App.svelte, around every page -->
<script lang="ts">
  import { setupThemeSpace } from "@themespace/svelte";

  setupThemeSpace();
</script>
```

```svelte
<!-- Your settings page -->
<script lang="ts">
  import { AppearancePanel, useThemeSpace } from "@themespace/svelte";

  const theme = useThemeSpace();
</script>

<p>It's {theme.appearance} now.</p>
<AppearancePanel online appName="Notebook" sliders={false} />
```

`setupThemeSpace` puts the theme on every page, and takes the options of React's provider.
The panel takes the same props as in React. `theme.settings` and `theme.appearance`
follow the person's choice; change it with `theme.setSettings`. Read them from `theme`
each time: taken out of it, as in `const { appearance } = theme`, they stay as they were.

## SvelteKit

Set it up in the root layout:

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import { setupThemeSpace } from "@themespace/svelte";
  import { themeScript } from "@themespace/svelte/core";
  import "@themespace/svelte/styles.css";

  const { children } = $props();
  setupThemeSpace();
</script>

<svelte:head>
  {@html `<script>${themeScript()}</script>`}
</svelte:head>

{@render children()}
```

`themeScript()` puts the saved theme on before the page is drawn. A server doesn't know
what the person chose, so `theme` starts with the usual settings and has theirs once the
first component is mounted.

Choosing the themes and going online work as in [`@themespace/react`](../../js/README.md);
`@themespace/svelte/core` has the same functions as `@themespace/react/core`.
[How the framework packages fit together](../../docs/frameworks.md).

Include `dist/THIRD_PARTY_NOTICES.md` with your app.
