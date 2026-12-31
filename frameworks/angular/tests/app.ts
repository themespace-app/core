/** A small app: `server` draws it, `client` starts it or takes it over. */
import "@angular/compiler";
import {
  Component,
  inject,
  provideExperimentalZonelessChangeDetection,
  provideZoneChangeDetection,
  signal,
  type ApplicationConfig,
} from "@angular/core";
import { bootstrapApplication, provideClientHydration } from "@angular/platform-browser";
import { provideServerRendering, renderApplication } from "@angular/platform-server";
import { provideRouter, RouterOutlet } from "@angular/router";
import { AppearancePanel, provideThemeSpace, ThemeSpaceService } from "@themespace/angular";

/** Angular takes over a route's part of the page after the rest. */
@Component({ template: `<b [class]="theme.appearance()"></b>` })
class Route {
  theme = inject(ThemeSpaceService);
}

@Component({
  selector: "app-root",
  imports: [AppearancePanel, RouterOutlet],
  template: `
    <output [class]="theme.appearance()">{{ theme.settings().mode }}</output>
    <p>{{ saved }}</p>
    <router-outlet />
    @if (page() === "Settings") {
      <themespace-appearance-panel [sliders]="sliders()" popup="false" online />
    }
  `,
})
class App {
  theme = inject(ThemeSpaceService);
  page = signal("Settings");
  sliders = signal<boolean | undefined>(undefined);
  /** Not a signal, so only Angular's zone brings it to the page. */
  saved = "";
  constructor() {
    if (globalThis.location?.search === "?busy") setInterval(() => {}, 100);
  }
}

let app: App | undefined;
const config = (zoneless: boolean, drawn: boolean): ApplicationConfig => ({
  providers: [
    zoneless ? provideExperimentalZonelessChangeDetection() : provideZoneChangeDetection(),
    provideRouter([{ path: "**", component: Route }]),
    provideThemeSpace({ onChange: ({ mode }) => app && (app.saved += mode + " ") }),
    ...(drawn ? [provideClientHydration()] : []),
  ],
});

export const server = (document: string) =>
  renderApplication(
    (context) => {
      const { providers } = config(true, true);
      return bootstrapApplication(App, { providers: [...providers, provideServerRendering()] }, context);
    },
    { document },
  );
export async function client(zoneless: boolean, drawn: boolean) {
  const started = await bootstrapApplication(App, config(zoneless, drawn));
  app = started.components[0]!.instance as App;
  return { app, stop: () => started.destroy() };
}
