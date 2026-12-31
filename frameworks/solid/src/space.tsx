import {
  createContext,
  createEffect,
  createSignal,
  onCleanup,
  untrack,
  useContext,
  type Accessor,
  type ParentComponent,
} from "solid-js";
import {
  createThemeSpace,
  type Appearance,
  type Settings,
  type StoreOptions,
  type ThemeSpace,
} from "./web/index.js";

type Shared = {
  space: ThemeSpace;
  settings: Accessor<Settings>;
  appearance: Accessor<Appearance>;
};
// This is compiled by the app's own Solid, 1 or 2. A few things differ between them. An
// import that one of them lacks would stop the app, so these use what both have.
const Space = createContext<Shared | null>(null);
/** In Solid 2 a context is its own provider. */
const isSolid2 = typeof Space === "function";
const Provider = isSolid2 ? Space : (Space as { Provider: typeof Space }).Provider;

/** Does something with what's read, once it's on the page and after each change. */
export function follow<T>(read: () => T, act: (value: T) => void): void {
  if (isSolid2) createEffect(read, act);
  else
    (createEffect as unknown as (run: () => void) => void)(() => {
      const value = read();
      untrack(() => act(value));
    });
}

/**
 * Puts the person's theme on the page and remembers it. Wrap the whole app in one.
 * The options are read once, when it first appears.
 */
export const ThemeSpaceProvider: ParentComponent<StoreOptions> = (props) => {
  const space = untrack(() =>
    createThemeSpace({
      catalog: props.catalog,
      storageKey: props.storageKey,
      initial: props.initial,
      onChange: props.onChange,
    }),
  );
  const { store } = space;
  // Solid has to find what a server drew, so these start with what the server knew. The
  // person's own are there before anything is shown.
  const [settings, setSettings] = createSignal(store.initial);
  const [appearance, setAppearance] = createSignal<Appearance>(
    store.initial.mode === "dark" ? "dark" : "light",
  );
  const read = () => {
    setSettings(store.get());
    setAppearance(store.appearance());
  };
  onCleanup(store.subscribe(read));
  follow(() => undefined, read);
  onCleanup(space.destroy);
  return <Provider value={{ space, settings, appearance }}>{props.children}</Provider>;
};

export function useShared(): Shared {
  const shared = useContext(Space);
  if (!shared)
    throw new Error("Put <ThemeSpaceProvider> around the part of the app that uses ThemeSpace.");
  return shared;
}

/** The person's settings, the appearance on screen, and a way to change them. */
export function useThemeSpace(): {
  settings: Accessor<Settings>;
  appearance: Accessor<Appearance>;
  setSettings: (next: Settings) => void;
} {
  const { space, settings, appearance } = useShared();
  return { settings, appearance, setSettings: space.store.set };
}
