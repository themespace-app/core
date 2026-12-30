# @themespace/web

ThemeSpace's theme panel for any web page. It needs no framework: the small runtime it's
drawn with comes inside.

Not on npm yet. Build it here with `npm ci && npm run build`.

```html
<link rel="stylesheet" href="…/styles.css" />
<themespace-panel></themespace-panel>

<script type="module">
  import { createThemeSpace } from "@themespace/web";
  import "@themespace/web/element";

  const { store } = createThemeSpace();
</script>
```

Make the space on every page, so the theme is there and not just on the settings page.
Attributes are the panel's props: `online`, `server`, `app-name`, `sign-in`, and
`modes`, `themes`, `library`, `sliders` or `popup` with `="false"` to turn a part off.

Without the element, put a panel in any box:

```ts
const panel = createThemeSpace().panel(box, { online: true });
panel.update({ online: false });
panel.destroy();
```

`store.get()`, `store.set()`, `store.appearance()` and `store.subscribe()` read and follow
the person's choice.

Choosing the themes, stopping the flash on load and going online work as in
[`@themespace/react`](../../js/README.md); `@themespace/web/core` has the same functions as
`@themespace/react/core`.
[How the framework packages fit together](../../docs/frameworks.md).

Include `THIRD_PARTY_NOTICES.md` with your app.
