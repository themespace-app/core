import { createPortal, render, unmountComponentAtNode } from "./runtime";
import { createThemeStore, type StoreOptions, type ThemeStore } from "../../../js/src/core/store";
import { AppearancePanel, type AppearancePanelProps } from "../../../js/src/react/panel";
import { StoreProvider } from "../../../js/src/react/provider";

export type PanelProps = AppearancePanelProps;
export type MountedPanel = {
  /** Replaces every prop. */
  update(props?: PanelProps): void;
  destroy(): void;
};
export type ThemeSpace = {
  /** The person's settings: `get`, `set`, `appearance` and `subscribe`. */
  store: ThemeStore;
  /** Draws a settings panel inside an element. */
  panel(target: Element, props?: PanelProps): MountedPanel;
  /** Takes the panels away and stops following the computer and other tabs. */
  destroy(): void;
};

type Shown = { id: number; target: Element; props: PanelProps };
let current: ThemeSpace | undefined,
  /** Made because something needed one before the app made its own. */
  standIn: ThemeSpace | undefined;
const followers = new Set<() => void>();

/** The space made last, or a new one with the usual options. */
export function currentThemeSpace(): ThemeSpace {
  if (current) return current;
  const space = createThemeSpace();
  if (current) standIn = space;
  return space;
}
/** Says when there's another current space. */
export function followThemeSpace(follow: () => void): () => void {
  followers.add(follow);
  return () => void followers.delete(follow);
}

/**
 * Puts the person's theme on the page and remembers it. Make one when the app starts.
 * On a server it only holds what to start with.
 */
export function createThemeSpace(options: StoreOptions = {}): ThemeSpace {
  const store = createThemeStore(options);
  const inBrowser = typeof document !== "undefined";
  const stop = inBrowser ? store.start() : undefined;
  let shown: Shown[] = [],
    next = 0,
    host: HTMLElement | undefined;

  /** Some routers swap the body, or all that's in it, for the next page's. */
  const swapped = inBrowser ? new MutationObserver(stay) : undefined;
  function stay() {
    if (!host || host.isConnected) return;
    document.body.append(host);
    // Leaving the page closed the editor's layer, though it's still being used.
    for (const layer of host.querySelectorAll<HTMLElement>("[popover=manual]")) layer.showPopover?.();
    swapped!.observe(document.documentElement, { childList: true });
    swapped!.observe(document.body, { childList: true });
  }

  /** Every panel is part of one tree, so the editor outlives the page it was opened on. */
  function show(panels: Shown[]) {
    shown = panels;
    if (!host) {
      host = document.createElement("div");
      host.dataset.themespace = "";
    }
    stay();
    render(
      <StoreProvider store={store}>
        {shown.map(({ id, target, props }) =>
          createPortal(<AppearancePanel {...props} />, target, String(id)),
        )}
      </StoreProvider>,
      host,
    );
  }

  const space: ThemeSpace = {
    store,
    panel(target, props = {}) {
      if (!inBrowser) throw new Error("A ThemeSpace panel needs a page. Make it in the browser.");
      const id = next++;
      show([...shown, { id, target, props }]);
      return {
        update(now = {}) {
          if (shown.some((one) => one.id === id))
            show(shown.map((one) => (one.id === id ? { ...one, props: now } : one)));
        },
        destroy() {
          if (shown.some((one) => one.id === id)) show(shown.filter((one) => one.id !== id));
        },
      };
    },
    destroy() {
      stop?.();
      swapped?.disconnect();
      if (host) {
        unmountComponentAtNode(host);
        host.remove();
        host = undefined;
      }
      shown = [];
      if (current === space) current = undefined;
    },
  };
  // A server handles many people at once, so it keeps none.
  if (inBrowser) {
    current = space;
    for (const follow of followers) follow();
    // Two would each put their own theme on the page.
    standIn?.destroy();
    standIn = undefined;
  }
  return space;
}
