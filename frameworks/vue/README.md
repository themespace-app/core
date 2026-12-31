# @themespace/vue

ThemeSpace's theme panel for Vue 3.3 and newer, and for Nuxt. It's
[`@themespace/web`](../web/README.md) as a Vue component, with everything it needs inside.

Not on npm yet. Build `frameworks/web` first, then this with `npm ci && npm run build`.

```ts
// main.ts
import { createApp } from "vue";
import { themeSpacePlugin } from "@themespace/vue";
import "@themespace/vue/styles.css";
import App from "./App.vue";

createApp(App).use(themeSpacePlugin()).mount("#app");
```

```vue
<!-- Your settings page -->
<script setup lang="ts">
import { AppearancePanel, useThemeSpace } from "@themespace/vue";

const { settings, appearance, setSettings } = useThemeSpace();
</script>

<template>
  <AppearancePanel online app-name="Notebook" :sliders="false" />
</template>
```

The plugin puts the theme on every page, and takes the options of React's provider.
The panel takes the same props as in React. `settings` and `appearance` are refs that
follow the person's choice; change it with `setSettings`.

## Nuxt

```ts
// nuxt.config.ts
import { themeScript } from "@themespace/vue/core";

export default defineNuxtConfig({
  css: ["@themespace/vue/styles.css"],
  app: { head: { script: [{ innerHTML: themeScript() }] } },
});
```

```ts
// app/plugins/themespace.ts, or plugins/themespace.ts in Nuxt 3
import { themeSpacePlugin } from "@themespace/vue";

export default defineNuxtPlugin(({ vueApp }) => {
  vueApp.use(themeSpacePlugin());
});
```

`themeScript()` puts the saved theme on before the page is drawn. A server doesn't know
what the person chose, so `useThemeSpace()` starts with the usual settings there and has
theirs once the component is mounted.

## VitePress

Put the script in `.vitepress/config.ts` with `head: [["script", {}, themeScript()]]`,
and turn VitePress's own switch off with `appearance: false`. In `.vitepress/theme/index.ts`,
call `app.use(themeSpacePlugin())` in `enhanceApp`.

## Choosing the themes

This works as in [`@themespace/react`](../../js/README.md), with the functions from
`@themespace/vue/core`:

```ts
import { themeSpacePlugin } from "@themespace/vue";
import { createCatalog, themespace, tinted } from "@themespace/vue/core";

app.use(themeSpacePlugin({ catalog: createCatalog([themespace, tinted]) }));
```

[How the framework packages fit together](../../docs/frameworks.md).

Include `dist/THIRD_PARTY_NOTICES.md` with your app.
