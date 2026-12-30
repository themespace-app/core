import { createRootRoute, HeadContent, Link, Outlet, Scripts } from "@tanstack/react-router";
import { ThemeSpaceProvider, useThemeSpace } from "@themespace/react";
import { themeScript } from "@themespace/react/core";
import css from "@themespace/react/styles.css?url";

const Appearance = () => <output data-appearance>{useThemeSpace().appearance}</output>;

const Root = () => (
  <html lang="en" suppressHydrationWarning>
    <head>
      <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
      <HeadContent />
    </head>
    <body style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <ThemeSpaceProvider>
        <nav>
          <Link to="/">Settings</Link> <Link to="/notes">Notes</Link> <Appearance />
        </nav>
        <Outlet />
      </ThemeSpaceProvider>
      <Scripts />
    </body>
  </html>
);

export const Route = createRootRoute({ head: () => ({ links: [{ rel: "stylesheet", href: css }] }), component: Root });
