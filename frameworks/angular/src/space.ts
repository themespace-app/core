import { DOCUMENT, isPlatformBrowser } from "@angular/common";
import {
  afterNextRender,
  ApplicationRef,
  CSP_NONCE,
  DestroyRef,
  inject,
  Injectable,
  InjectionToken,
  makeEnvironmentProviders,
  makeStateKey,
  NgZone,
  PLATFORM_ID,
  provideEnvironmentInitializer,
  signal,
  TransferState,
  type EnvironmentProviders,
  type Signal,
} from "@angular/core";
import {
  createThemeSpace,
  themeScript,
  type Appearance,
  type PanelProps,
  type Settings,
  type StoreOptions,
} from "@themespace/web";

const Options = new InjectionToken<StoreOptions>("ThemeSpace options", {
  providedIn: "root",
  factory: () => ({}),
});

/** Says that a server drew the page. */
const drawnKey = makeStateKey<boolean>("themespace");

/** The person's settings, the appearance on screen, and a way to change them. */
@Injectable({ providedIn: "root" })
export class ThemeSpaceService {
  readonly #zone = inject(NgZone);
  readonly #options = inject(Options);
  // Apart from Angular's zone, or everything the panel does would check the whole app.
  readonly #space = this.#zone.runOutsideAngular(() =>
    createThemeSpace({
      ...this.#options,
      onChange: (settings) => this.#zone.run(() => this.#options.onChange?.(settings)),
    }),
  );
  readonly #settings = signal(this.#space.store.initial);
  readonly #appearance = signal<Appearance>(
    this.#space.store.initial.mode === "dark" ? "dark" : "light",
  );
  readonly settings: Signal<Settings> = this.#settings.asReadonly();
  readonly appearance: Signal<Appearance> = this.#appearance.asReadonly();

  constructor() {
    const { store } = this.#space,
      transfer = inject(TransferState);
    const read = () => {
      this.#settings.set(store.get());
      this.#appearance.set(store.appearance());
    };
    const stop = store.subscribe(read);
    inject(DestroyRef).onDestroy(() => {
      stop();
      this.#space.destroy();
    });
    if (!isPlatformBrowser(inject(PLATFORM_ID))) {
      transfer.set(drawnKey, true);
      putScript(inject(DOCUMENT), this.#options.storageKey, inject(CSP_NONCE, { optional: true }));
    } else if (transfer.hasKey(drawnKey)) this.#onceTakenOver(read);
    else read();
  }
  /**
   * Angular keeps the classes a server drew, so what's read stays as it was there until every
   * part of the page is Angular's. The router starts right after the first render, and before
   * that an app can already say it's stable. One that's always busy never says so, and
   * Angular gives up on it after 10 seconds too.
   */
  #onceTakenOver(read: () => void) {
    const app = inject(ApplicationRef);
    afterNextRender(() =>
      this.#zone.runOutsideAngular(() => {
        const late = setTimeout(read, 10_000);
        void Promise.resolve()
          .then(() => app.whenStable())
          .then(() => (clearTimeout(late), read()));
      }),
    );
  }
  setSettings(next: Settings): void {
    this.#space.store.set(next);
  }
  /** @internal */
  panel(target: Element, props: PanelProps) {
    const panel = this.#zone.runOutsideAngular(() => this.#space.panel(target, props));
    return {
      update: (now: PanelProps) => this.#zone.runOutsideAngular(() => panel.update(now)),
      destroy: () => panel.destroy(),
    };
  }
}

/**
 * Puts the saved theme on a page a server draws, before anything is shown. Angular's
 * `index.html` can't run code, so this is the only place that knows the `storageKey`.
 */
function putScript(page: Document, storageKey: string | null | undefined, nonce: string | null) {
  if (storageKey === null) return;
  const script = page.createElement("script");
  if (nonce) script.setAttribute("nonce", nonce);
  script.textContent = themeScript(storageKey);
  // The page a server makes lacks `prepend`.
  page.head.insertBefore(script, page.head.firstChild);
}

/** Puts the person's theme on every page and remembers it. The options are read once. */
export function provideThemeSpace(options: StoreOptions = {}): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: Options, useValue: options },
    provideEnvironmentInitializer(() => void inject(ThemeSpaceService)),
  ]);
}
