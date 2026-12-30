import { getContext, onDestroy, onMount, setContext } from "svelte";
import {
  createThemeSpace,
  type Appearance,
  type Settings,
  type StoreOptions,
  type ThemeSpace,
} from "../web/index.js";

const key = Symbol("ThemeSpace");

/** The person's settings, the appearance on screen, and a way to change them. */
export type Current = {
  readonly settings: Settings;
  readonly appearance: Appearance;
  setSettings(next: Settings): void;
};
type Shared = { space: ThemeSpace; theme: Current; read: () => void };

/**
 * Puts the person's theme on the page and remembers it. Call it once, in the layout or
 * component around the whole app. The options are read once.
 */
export function setupThemeSpace(options?: StoreOptions): Current {
  const space = createThemeSpace(options),
    { store } = space;
  // What a server knows. The page takes over from a server's with the same, and reads the
  // person's choice once it has.
  let settings = $state.raw(store.initial),
    appearance = $state.raw<Appearance>(store.initial.mode === "dark" ? "dark" : "light");
  const read = () => {
    settings = store.get();
    appearance = store.appearance();
  };
  const theme: Current = {
    get settings() {
      return settings;
    },
    get appearance() {
      return appearance;
    },
    setSettings: store.set,
  };
  setContext<Shared>(key, { space, theme, read });
  onMount(() => {
    read();
    return store.subscribe(read);
  });
  onDestroy(space.destroy);
  return theme;
}

export function getShared(): Shared {
  const shared = getContext<Shared | undefined>(key);
  if (!shared) throw new Error("Call setupThemeSpace() in the layout around the app first.");
  return shared;
}

/** The person's settings, the appearance on screen, and a way to change them. */
export function useThemeSpace(): Current {
  const { theme, read } = getShared();
  // Components are mounted before the layout around them, and may read it as they are.
  onMount(read);
  return theme;
}
