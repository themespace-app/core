import { Head, Html, Main, NextScript } from "next/document";
import { themeScript } from "@themespace/react/core";

export default function Document() {
  return (
    <Html lang="en" suppressHydrationWarning>
      <Head>
        <script dangerouslySetInnerHTML={{ __html: themeScript() }} />
      </Head>
      <body style={{ background: "var(--background)", color: "var(--foreground)" }}>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
