import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  untracked,
} from "@angular/core";
import type { PanelProps } from "@themespace/web";
import { ThemeSpaceService } from "./space";

/** So `online` alone works in a template, and `undefined` still means the usual. */
const onOff = (value: boolean | string | undefined): boolean | undefined =>
  value === undefined ? undefined : booleanAttribute(value);

/** The settings panel. Its inputs are `AppearancePanel`'s props in the other frameworks. */
@Component({
  selector: "themespace-appearance-panel",
  template: "",
  host: { class: "tsp-host" },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppearancePanel {
  /** The System, Light and Dark tiles. */
  readonly modes = input(undefined, { transform: onOff });
  /** The theme cards. */
  readonly themes = input(undefined, { transform: onOff });
  /** Making, adding, changing and removing themes. */
  readonly library = input(undefined, { transform: onOff });
  /** Text size, contrast, roundness and the rest. */
  readonly sliders = input(undefined, { transform: onOff });
  /** The editor and "Add a theme" in windows of their own, not in the panel's place. */
  readonly popup = input(undefined, { transform: onOff });
  /** Themes people publish, and codes and links from ThemeSpace. */
  readonly online = input(undefined, { transform: onOff });
  /** Where codes and published themes come from. */
  readonly server = input<string>();
  /** How someone opens their private themes. Use `code` only in a desktop app. */
  readonly signIn = input<"window" | "code">();
  /** What people see your app called when they approve its sign-in. */
  readonly appName = input<string>();
  /** Opens a page in the person's browser, where `window.open` doesn't. */
  readonly openPage = input<(address: string) => void>();
  readonly className = input<string>();

  constructor() {
    const space = inject(ThemeSpaceService),
      host: HTMLElement = inject(ElementRef).nativeElement;
    const props = computed<PanelProps>(() => ({
      modes: this.modes(),
      themes: this.themes(),
      library: this.library(),
      sliders: this.sliders(),
      popup: this.popup(),
      online: this.online(),
      server: this.server(),
      signIn: this.signIn(),
      appName: this.appName(),
      openPage: this.openPage(),
      className: this.className(),
    }));
    let panel: ReturnType<ThemeSpaceService["panel"]> | undefined;
    // Only in a browser, and once Angular has taken over what a server drew.
    afterNextRender(() => (panel = space.panel(host, untracked(props))));
    effect(() => {
      const now = props();
      untracked(() => panel?.update(now));
    });
    inject(DestroyRef).onDestroy(() => panel?.destroy());
  }
}
