import { component$ } from "@builder.io/qwik";
import { QwikCityProvider, RouterOutlet } from "@builder.io/qwik-city";
import { themeScript } from "@themespace/web/core";
import "@themespace/web/styles.css";

export default component$(() => (
  <QwikCityProvider>
    <head>
      <meta charset="utf-8" />
      <title>Notebook</title>
      <script dangerouslySetInnerHTML={themeScript()} />
    </head>
    <body style={{ background: "var(--background)", color: "var(--foreground)" }}>
      <RouterOutlet />
    </body>
  </QwikCityProvider>
));
