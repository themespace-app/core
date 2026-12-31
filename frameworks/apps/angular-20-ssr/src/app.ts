import { Component, inject, type ApplicationConfig } from "@angular/core";
import { provideClientHydration, withEventReplay } from "@angular/platform-browser";
import { provideRouter, RouterLink, RouterOutlet } from "@angular/router";
import { AppearancePanel, provideThemeSpace, ThemeSpaceService } from "@themespace/angular";

@Component({
  imports: [AppearancePanel],
  template: `<themespace-appearance-panel />`,
})
class Settings {}

@Component({ template: `<p>Trains leave at 9:12.</p>` })
class Notes {}

@Component({
  selector: "app-root",
  imports: [RouterLink, RouterOutlet],
  template: `
    <main style="background: var(--background); color: var(--foreground)">
      <a routerLink="/">Settings</a> <a routerLink="/notes">Notes</a>
      <output data-appearance>{{ theme.appearance() }}</output>
      <router-outlet />
    </main>
  `,
})
export class App {
  theme = inject(ThemeSpaceService);
}

export const config: ApplicationConfig = {
  providers: [
    provideThemeSpace(),
    provideClientHydration(withEventReplay()),
    provideRouter([
      { path: "", component: Settings },
      { path: "notes", component: Notes },
    ]),
  ],
};
