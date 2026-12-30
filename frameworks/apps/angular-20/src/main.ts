import { Component, inject, provideZoneChangeDetection } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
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
class App {
  theme = inject(ThemeSpaceService);
}

bootstrapApplication(App, {
  providers: [
    provideZoneChangeDetection(),
    provideThemeSpace(),
    provideRouter([
      { path: "", component: Settings },
      { path: "notes", component: Notes },
    ]),
  ],
}).catch(console.error);
