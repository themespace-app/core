import { createSignal, For, Show } from "solid-js";
import { render } from "@solidjs/web";
import { AppearancePanel, ThemeSpaceProvider, useThemeSpace } from "@themespace/solid";
import "@themespace/solid/styles.css";

function App() {
  const [page, setPage] = createSignal("Settings");
  const { appearance } = useThemeSpace();
  return (
    <main style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <For each={["Settings", "Notes"]}>{(name) => <button onClick={() => setPage(name)}>{name}</button>}</For>
      <output data-appearance>{appearance()}</output>
      <Show when={page() === "Settings"} fallback={<p>Trains leave at 9:12.</p>}>
        <AppearancePanel />
      </Show>
    </main>
  );
}

render(
  () => (
    <ThemeSpaceProvider>
      <App />
    </ThemeSpaceProvider>
  ),
  document.getElementById("root")!,
);
