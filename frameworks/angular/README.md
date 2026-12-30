# @themespace/angular

ThemeSpace's theme panel for Angular 19 and newer, with or without zone.js.

Not on npm yet. Build `../web` first, then this with `npm ci && npm run build`. The package
is `dist`.

Add the panel's look to `styles` in `angular.json`:

```json
"styles": ["@themespace/angular/styles.css", "src/styles.css"]
```

Set it up once, for the whole app:

```ts
import { provideThemeSpace } from "@themespace/angular";

export const appConfig: ApplicationConfig = {
  providers: [provideThemeSpace()],
};
```

Then put the panel on your settings page:

```ts
import { AppearancePanel } from "@themespace/angular";

@Component({
  imports: [AppearancePanel],
  template: `<themespace-appearance-panel online appName="Notebook" />`,
})
export class Settings {}
```

Its inputs are the panel's props: `online`, `server`, `appName`, `signIn`, `openPage`,
`className`, and `modes`, `themes`, `library`, `sliders` or `popup` with `="false"` to turn a
part off. `provideThemeSpace` takes the same options as the React provider.

`ThemeSpaceService` reads and changes the person's choice:

```ts
theme = inject(ThemeSpaceService);

theme.appearance(); // "light" or "dark", a signal
theme.settings(); // a signal too
theme.setSettings({ ...theme.settings(), mode: "dark" });
```

## When a server draws the pages

There's nothing to add. `provideThemeSpace` puts `themeScript()` in the `<head>` of every page
that's drawn on a server or while building, with your `storageKey`, so the saved theme is
there before the page is. If your app sets Angular's `CSP_NONCE`, the script has it.

`appearance` and `settings` say what the server knew until Angular has taken over the page.

## More

Choosing the themes and going online work as in [`@themespace/react`](../../js/README.md);
`@themespace/angular/core` has the same functions as `@themespace/react/core`.
[How the framework packages fit together](../../docs/frameworks.md).

Include `THIRD_PARTY_NOTICES.md` with your app.
