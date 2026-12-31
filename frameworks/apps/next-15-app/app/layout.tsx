import Link from "next/link";
import { themeScript } from "@themespace/react/core";
import "@themespace/react/styles.css";
import { Appearance, Providers } from "./providers";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
      </head>
      <body style={{ background: "var(--background)", color: "var(--foreground)" }}>
        <Providers>
          <nav>
            <Link href="/">Settings</Link> <Link href="/notes">Notes</Link> <Appearance />
          </nav>
          {children}
        </Providers>
      </body>
    </html>
  );
}
