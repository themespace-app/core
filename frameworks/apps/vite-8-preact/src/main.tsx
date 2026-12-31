import { render } from "preact";
import { useState } from "preact/hooks";
import { AppearancePanel, ThemeSpaceProvider, useThemeSpace } from "@themespace/react";
import "@themespace/react/styles.css";

function App() {
  const [page, setPage] = useState("Settings");
  return (
    <main style={{ background: "var(--background)", color: "var(--foreground)" }}>
      {["Settings", "Notes"].map((name) => (
        <button key={name} onClick={() => setPage(name)}>
          {name}
        </button>
      ))}
      <output data-appearance>{useThemeSpace().appearance}</output>
      {page === "Settings" ? <AppearancePanel /> : <p>Trains leave at 9:12.</p>}
    </main>
  );
}

render(
  <ThemeSpaceProvider>
    <App />
  </ThemeSpaceProvider>,
  document.getElementById("root")!,
);
