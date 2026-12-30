import { Component, h, State } from "@stencil/core";
import { createThemeSpace } from "@themespace/web";
import "@themespace/web/element";

const { store } = createThemeSpace();

// Without a shadow root, the page's styles reach the panel.
@Component({ tag: "notebook-app" })
export class NotebookApp {
  @State() page = "Settings";
  @State() appearance = store.appearance();
  private stop?: () => void;

  connectedCallback() {
    this.stop = store.subscribe(() => (this.appearance = store.appearance()));
  }
  disconnectedCallback() {
    this.stop?.();
  }
  render() {
    return (
      <main>
        {["Settings", "Notes"].map((name) => (
          <button onClick={() => (this.page = name)}>{name}</button>
        ))}
        <output data-appearance>{this.appearance}</output>
        {this.page === "Settings" ? <themespace-panel></themespace-panel> : <p>Trains leave at 9:12.</p>}
      </main>
    );
  }
}
