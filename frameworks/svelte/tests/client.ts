import { flushSync, hydrate, mount, unmount } from "svelte";
import { currentThemeSpace } from "@themespace/svelte";
import App from "./App.svelte";
import { app } from "./state.svelte.js";

export function client(drawn: boolean) {
  const shown = (drawn ? hydrate : mount)(App, { target: document.getElementById("app")! });
  flushSync();
  return { app, flushSync, currentThemeSpace, stop: () => unmount(shown) };
}
Object.assign(globalThis, { client });
