import { currentThemeSpace, followThemeSpace, type MountedPanel, type PanelProps, type ThemeSpace } from "./space";

/** Every prop that can be written in HTML, by its attribute's name. */
const attributes = {
  modes: "modes",
  themes: "themes",
  library: "library",
  sliders: "sliders",
  popup: "popup",
  online: "online",
  server: "server",
  "sign-in": "signIn",
  "app-name": "appName",
} as const satisfies Record<string, keyof PanelProps>;
const texts = new Set<keyof PanelProps>(["server", "signIn", "appName"]);
const names = [...Object.values(attributes), "openPage"] as const;

/** `<themespace-panel online app-name="Notebook">`. `popup="false"` turns a part off. */
export class ThemeSpacePanel extends (globalThis.HTMLElement ?? (class {} as typeof HTMLElement)) {
  static observedAttributes = Object.keys(attributes);
  /** The space to use, instead of the one the page made last. */
  space?: ThemeSpace;
  #props: PanelProps = {};
  #panel?: MountedPanel;
  #unfollow?: () => void;

  /** What the panel gets. Each prop can also be set by its own name. */
  get props(): PanelProps {
    return this.#props;
  }
  set props(next: PanelProps) {
    this.#props = next;
    this.#panel?.update(next);
  }
  connectedCallback() {
    // Set before the element was defined, these hide the setters.
    for (const name of [...names, "props", "space"] as const)
      if (Object.hasOwn(this, name)) {
        const value = this[name as "props"];
        delete (this as Record<string, unknown>)[name];
        if (value !== undefined) this[name as "props"] = value;
      }
    this.classList.add("tsp-host");
    // A page that a router kept, for the Back button, has what an old panel drew.
    if (!this.#panel) this.replaceChildren();
    this.#draw();
    // A page's element can be there before its script makes the space.
    if (!this.space) this.#unfollow = followThemeSpace(() => this.#draw());
  }
  #draw() {
    this.#panel?.destroy();
    this.#panel = (this.space ?? currentThemeSpace()).panel(this, this.#props);
  }
  disconnectedCallback() {
    this.#unfollow?.();
    this.#panel?.destroy();
    this.#panel = undefined;
  }
  attributeChangedCallback(attribute: string, _: string | null, text: string | null) {
    const name = attributes[attribute as keyof typeof attributes];
    this.props = {
      ...this.#props,
      [name]: text === null ? undefined : texts.has(name) ? text : text !== "false",
    };
  }
}
for (const name of names)
  Object.defineProperty(ThemeSpacePanel.prototype, name, {
    configurable: true,
    get(this: ThemeSpacePanel) {
      return this.props[name];
    },
    set(this: ThemeSpacePanel, value: unknown) {
      this.props = { ...this.props, [name]: value };
    },
  });

if (globalThis.customElements && !customElements.get("themespace-panel"))
  customElements.define("themespace-panel", ThemeSpacePanel);

declare global {
  interface HTMLElementTagNameMap {
    "themespace-panel": ThemeSpacePanel;
  }
}
