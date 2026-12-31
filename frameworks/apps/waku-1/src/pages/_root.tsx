import type { ReactNode } from "react";
import { themeScript } from "@themespace/react/core";
import "@themespace/react/styles.css";

export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
      </head>
      <body style={{ background: "var(--background)", color: "var(--foreground)" }}>{children}</body>
    </html>
  );
}
