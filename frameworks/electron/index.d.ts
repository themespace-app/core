export type ConnectOptions = {
  /** What people's other apps call this one. Without it, `app.getName()`. */
  name?: string;
  /**
   * Whether a page may use the hub, by its address. Without it, your app's own pages may:
   * those that aren't on the web, and a dev server's while the app isn't packaged.
   */
  allow?: (address: string) => boolean;
  /**
   * Whether colors on Wayland are shown as they're written, as other apps do. On unless you
   * say `false`, which an app that shows HDR may want.
   */
  exactColors?: boolean;
};
/** Connects the panel to the person's other apps. Call it in the main process, before the app is ready. */
export function connect(options?: ConnectOptions): void;
