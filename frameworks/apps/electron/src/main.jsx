import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { AppearancePanel, ThemeSpaceProvider, useThemeSpace } from "@themespace/react";
import "@themespace/react/styles.css";
import "./app.css";

function App() {
  const [page, setPage] = useState("Settings");
  return (
    <main>
      {["Settings", "Notes"].map((name) => (
        <button key={name} onClick={() => setPage(name)}>
          {name}
        </button>
      ))}
      <output data-appearance>{useThemeSpace().appearance}</output>
      {page === "Settings" ? (
        <AppearancePanel online signIn="code" appName="Notebook" openPage={window.desktop.openPage} />
      ) : (
        <p>Trains leave at 9:12.</p>
      )}
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ThemeSpaceProvider>
      <App />
    </ThemeSpaceProvider>
  </StrictMode>,
);
