/** A small app, compiled once for each Solid: `server` draws it, `client` takes it over. */
import { createSignal, Show } from "solid-js";
import { generateHydrationScript, hydrate, render, renderToString } from "@solidjs/web";
import { AppearancePanel, ThemeSpaceProvider, useThemeSpace } from "../dist/index.js";

const [page, setPage] = createSignal("Settings"),
  [sliders, setSliders] = createSignal<boolean | undefined>();
let theme: ReturnType<typeof useThemeSpace>;
/** What `onChange` was given. */
const saved: string[] = [];

function Root() {
  theme = useThemeSpace();
  return (
    <main>
      <output class={theme.appearance()}>{theme.settings().mode}</output>
      <p>{useThemeSpace().appearance()}</p>
      <Show when={page() === "Settings"} fallback={<b>Notes</b>}>
        <AppearancePanel sliders={sliders()} />
      </Show>
    </main>
  );
}
const App = () => (
  <ThemeSpaceProvider onChange={({ mode }) => saved.push(mode)}>
    <Root />
  </ThemeSpaceProvider>
);

export const server = () => ({ head: generateHydrationScript(), body: renderToString(App) });
export function client(drawn: boolean) {
  const root = document.getElementById("app")!;
  const stop = (drawn ? hydrate : render)(App, root);
  const pick = (mode: "light" | "dark") => theme.setSettings({ ...theme.settings(), mode });
  return { stop, setPage, setSliders, saved, pick };
}
Object.assign(globalThis, { client });
