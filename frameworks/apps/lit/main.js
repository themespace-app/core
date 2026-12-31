import { css, html, LitElement, unsafeCSS } from "lit";
import { createThemeSpace } from "@themespace/web";
import "@themespace/web/element";
import "@themespace/web/styles.css";
// The page's styles don't reach into a shadow root, so the panel needs them there too.
import styles from "@themespace/web/styles.css?inline";

const { store } = createThemeSpace();

class NotebookApp extends LitElement {
  static properties = { page: { state: true } };
  static styles = [unsafeCSS(styles), css`:host { display: block; }`];

  constructor() {
    super();
    this.page = "Settings";
  }
  connectedCallback() {
    super.connectedCallback();
    this.stop = store.subscribe(() => this.requestUpdate());
  }
  disconnectedCallback() {
    super.disconnectedCallback();
    this.stop();
  }
  render() {
    return html`
      ${["Settings", "Notes"].map((name) => html`<button @click=${() => (this.page = name)}>${name}</button> `)}
      <output data-appearance>${store.appearance()}</output>
      ${this.page === "Settings" ? html`<themespace-panel></themespace-panel>` : html`<p>Trains leave at 9:12.</p>`}
    `;
  }
}
customElements.define("notebook-app", NotebookApp);
