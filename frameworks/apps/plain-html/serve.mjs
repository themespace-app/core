/** Any server of files will do. This one adds `themeScript`, as an app's build would. */
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";

const types = { html: "text/html", js: "text/javascript", css: "text/css" };
createServer(async (request, response) => {
  const path = new URL(request.url, "http://x").pathname;
  try {
    const file = path === "/" ? "/index.html" : path;
    const body = await readFile(new URL(`.${file}`, import.meta.url));
    response.writeHead(200, { "Content-Type": types[file.split(".").at(-1)] ?? "text/plain" }).end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(Number(process.env.PORT), "localhost");
