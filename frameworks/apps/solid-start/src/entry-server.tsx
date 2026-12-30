// @refresh reload
import { createHandler, StartServer } from "@solidjs/start/server";
import { themeScript } from "@themespace/solid/core";

export default createHandler(() => (
  <StartServer
    document={({ assets, children, scripts }) => (
      <html lang="en">
        <head>
          <script innerHTML={themeScript()} />
          {assets}
        </head>
        <body>
          <div id="app">{children}</div>
          {scripts}
        </body>
      </html>
    )}
  />
));
