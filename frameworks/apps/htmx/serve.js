import express from "express";
import { themeScript } from "@themespace/web/core";

const page = (content) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Notebook</title>
    <script>${themeScript()}</script>
    <link rel="stylesheet" href="/themespace/styles.css" />
    <script src="/htmx/htmx.min.js"></script>
    <script type="module" src="/app.js"></script>
  </head>
  <body hx-boost="true" style="background: var(--background); color: var(--foreground)">
    <nav><a href="/">Settings</a> <a href="/notes">Notes</a> <output data-appearance></output></nav>
    ${content}
  </body>
</html>`;

express()
  .use("/themespace", express.static("node_modules/@themespace/web/dist"))
  .use("/htmx", express.static("node_modules/htmx.org/dist"))
  .use(express.static("public"))
  .get("/", (_, response) => response.send(page("<themespace-panel></themespace-panel>")))
  .get("/notes", (_, response) => response.send(page("<p>Trains leave at 9:12.</p>")))
  .listen(process.env.PORT);
