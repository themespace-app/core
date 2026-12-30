import { A, Router } from "@solidjs/router";
import { FileRoutes } from "@solidjs/start/router";
import { Suspense } from "solid-js";
import { ThemeSpaceProvider, useThemeSpace } from "@themespace/solid";
import "@themespace/solid/styles.css";

const Appearance = () => <output data-appearance>{useThemeSpace().appearance()}</output>;

export default function App() {
  return (
    <ThemeSpaceProvider>
      <Router
        root={(props) => (
          <main style={{ background: "var(--background)", color: "var(--foreground)" }}>
            <A href="/">Settings</A> <A href="/notes">Notes</A> <Appearance />
            <Suspense>{props.children}</Suspense>
          </main>
        )}
      >
        <FileRoutes />
      </Router>
    </ThemeSpaceProvider>
  );
}
