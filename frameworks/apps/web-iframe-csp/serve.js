import { createHash } from "node:crypto";
import express from "express";
import { themeScript } from "@themespace/web/core";

// The only script written in the page. It's the same every time, so its hash is all it needs.
const script = themeScript();
const hash = createHash("sha256").update(script).digest("base64");
const page = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Notebook</title>
    <script>${script}</script>
    <link rel="stylesheet" href="/themespace/styles.css" />
    <link rel="stylesheet" href="/app.css" />
    <script type="module" src="/app.js"></script>
  </head>
  <body>
    <button>Settings</button> <button>Notes</button> <output data-appearance></output>
    <main><themespace-panel></themespace-panel></main>
  </body>
</html>`;

express()
  .use((_, response, next) => {
    response.set("Content-Security-Policy", `default-src 'none'; script-src 'self' 'sha256-${hash}'; style-src 'self'`);
    next();
  })
  .use("/themespace", express.static("node_modules/@themespace/web/dist"))
  .use(express.static("public"))
  .get("/", (_, response) => response.send(page))
  .listen(process.env.PORT);
