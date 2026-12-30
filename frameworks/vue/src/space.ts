import {
  getCurrentInstance,
  inject,
  onMounted,
  onScopeDispose,
  shallowRef,
  type App,
  type InjectionKey,
  type Ref,
} from "vue";
import {
  createThemeSpace,
  type Appearance,
  type Settings,
  type StoreOptions,
  type ThemeSpace,
} from "./web/index.js";

const key: InjectionKey<ThemeSpace> = Symbol("ThemeSpace");

/** Puts the person's theme on the page and remembers it: `app.use(themeSpacePlugin())`. */
export function themeSpacePlugin(options?: StoreOptions): { install(app: App): void } {
  return {
    // Made here and not sooner, so each app a server draws gets its own.
    install(app) {
      const space = createThemeSpace(options);
      app.provide(key, space);
      // `app.onUnmount` only came with Vue 3.5.
      const unmount = app.unmount;
      app.unmount = () => {
        unmount();
        space.destroy();
      };
    },
  };
}

export function useSpace(): ThemeSpace {
  const space = inject(key, undefined);
  if (!space) throw new Error("Add ThemeSpace to the app first: app.use(themeSpacePlugin()).");
  return space;
}

/** The person's settings, the appearance on screen, and a way to change them. */
export function useThemeSpace(): {
  settings: Readonly<Ref<Settings>>;
  appearance: Readonly<Ref<Appearance>>;
  setSettings: (next: Settings) => void;
} {
  const { store } = useSpace();
  const settings = shallowRef(store.initial),
    appearance = shallowRef<Appearance>(store.initial.mode === "dark" ? "dark" : "light");
  const read = () => {
    settings.value = store.get();
    appearance.value = store.appearance();
  };
  let stop: (() => void) | undefined;
  const follow = () => {
    read();
    stop = store.subscribe(read);
  };
  // A component that takes over what a server drew has its element already. It has to
  // start with what the server knew, or Vue finds something else than it expects.
  if (getCurrentInstance()?.vnode.el) onMounted(follow);
  else follow();
  onScopeDispose(() => stop?.());
  return { settings, appearance, setSettings: store.set };
}
