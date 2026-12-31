import { Link, Links, Meta, Outlet, Scripts, ScrollRestoration } from "@remix-run/react";
import { ThemeSpaceProvider, useThemeSpace } from "@themespace/react";
import { themeScript } from "@themespace/react/core";
import "@themespace/react/styles.css";

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
        <Meta />
        <Links />
      </head>
      <body style={{ background: "var(--background)", color: "var(--foreground)" }}>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

const Appearance = () => <output data-appearance>{useThemeSpace().appearance}</output>;

export default function App() {
  return (
    <ThemeSpaceProvider>
      <nav>
        <Link to="/">Settings</Link> <Link to="/notes">Notes</Link> <Appearance />
      </nav>
      <Outlet />
    </ThemeSpaceProvider>
  );
}
