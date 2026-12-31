import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { transformAsync } from "@babel/core";
import { build, type Plugin } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";

const folder = mkdtempSync(join(tmpdir(), "themespace-solid-"));
const { resolve } = createRequire(import.meta.url);
type Client = (typeof import("./app"))["client"];
declare global {
  // What `open` leaves on the page.
  var app: ReturnType<Client>, kept: boolean, soon: () => Promise<void>;
}
let browser: Browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium-browser" });
});
after(async () => {
  await browser.close();
  rmSync(folder, { recursive: true });
});

/** Compiles the app and the package together, as an app's own Solid does. */
const compile = (solid: string, generate: "dom" | "ssr"): Plugin => ({
  name: "solid",
  setup({ onLoad }) {
    onLoad({ filter: /\.[jt]sx$/ }, async ({ path }) => {
      const options = { generate, hydratable: true };
      const result = await transformAsync(readFileSync(path, "utf8"), {
        filename: path,
        configFile: false,
        parserOpts: { plugins: ["jsx", "typescript"] },
        ...(solid === "solid-first"
          ? { presets: [[resolve("babel-preset-solid"), options]] }
          : { plugins: [[resolve("@solidjs/babel-plugin"), options]] }),
      });
      return { contents: result!.code!, loader: "ts" };
    });
  },
});

test("both entries share one copy of everything", async () => {
  const core = await import("../dist/core.js"),
    web = await import("../dist/web/index.js");
  assert.equal(core.createCatalog, web.createCatalog);
  assert.match(readFileSync(new URL("../dist/space.jsx", import.meta.url), "utf8"), /from "\.\/web\/index\.js"/);
});

// The first version that's supported, and the newest.
for (const solid of ["solid-first", "solid-js"])
  describe(JSON.parse(readFileSync(new URL(`../node_modules/${solid}/package.json`, import.meta.url), "utf8")).version, () => {
    let site: Server, address: string, drawn: { head: string; body: string };
    before(async () => {
      const shared = {
        entryPoints: [fileURLToPath(new URL("app.tsx", import.meta.url))],
        bundle: true,
        ...(solid === "solid-first" && { alias: { "solid-js": solid, "@solidjs/web": `${solid}/web` } }),
      };
      const at = join(folder, solid);
      await build({ ...shared, platform: "node", format: "cjs", outfile: join(at, "server.cjs"), conditions: ["node", "development"], plugins: [compile(solid, "ssr")] });
      await build({ ...shared, platform: "browser", format: "esm", splitting: true, outdir: at, conditions: ["browser", "development"], plugins: [compile(solid, "dom")] });
      const { server } = createRequire(import.meta.url)(join(at, "server.cjs")) as typeof import("./app");
      drawn = server();
      site = createServer((request, response) => {
        const path = new URL(request.url!, "http://x").pathname;
        if (path.endsWith(".js"))
          return response.writeHead(200, { "Content-Type": "text/javascript" }).end(readFileSync(join(at, path)));
        const { head, body } = path === "/drawn" ? drawn : { head: "", body: "" };
        response
          .writeHead(200, { "Content-Type": "text/html" })
          .end(`<!doctype html><link rel="icon" href="data:,">${head}<body><div id="app">${body}</div>`);
      }).listen(0, "127.0.0.1");
      await new Promise((ready) => site.once("listening", ready));
      address = `http://127.0.0.1:${(site.address() as { port: number }).port}`;
    });
    after(() => void site?.close());

    /** Opens a page and starts the app on it. `saved` is what the browser remembers. */
    async function open(path: string, saved: object | undefined, run: (page: Page) => Promise<void>) {
      const context = await browser.newContext({ colorScheme: "light" }),
        page = await context.newPage(),
        said: string[] = [];
      page.on("pageerror", (error) => said.push(String(error)));
      page.on("console", (one) => ["error", "warning"].includes(one.type()) && said.push(one.text()));
      // tsx keeps the names of functions with a helper that the page lacks.
      await page.addInitScript("globalThis.__name = (run) => run; globalThis.soon = () => new Promise((ready) => setTimeout(ready, 50))");
      if (saved) await page.addInitScript((text) => localStorage.setItem("themespace", text), JSON.stringify(saved));
      await page.goto(address + path);
      await page.evaluate(async (drawn) => {
        const box = document.querySelector(".tsp-host");
        await import("/app.js" as string);
        globalThis.app = (globalThis as unknown as { client: Client }).client(drawn);
        await soon();
        globalThis.kept = box === document.querySelector(".tsp-host");
      }, path === "/drawn");
      await run(page);
      assert.deepEqual(said, []);
      await context.close();
    }

    test("a server draws an empty box and what people start with", () => {
      assert.match(drawn.body, /<output[^>]* class="light"[^>]*>system</);
      assert.match(drawn.body, /<div[^>]* class="tsp-host"[^>]*><\/div>/);
    });

    test("the page takes over from the server when the person had picked dark", () =>
      open("/drawn", { mode: "dark" }, async (page) => {
        const seen = await page.evaluate(() => ({
          kept,
          says: [document.querySelector("output")!.className, document.querySelector("output")!.textContent, document.querySelector("p")!.textContent],
          panels: document.querySelectorAll(".tsp-host .tsp-panel").length,
        }));
        assert.deepEqual(seen, { kept: true, says: ["dark", "dark", "dark"], panels: 1 });
      }));

    test("the app changes the settings, and hears when the person does", () =>
      open("/", undefined, async (page) => {
        const says = () => page.evaluate(async () => (await soon(), document.querySelector("p")!.textContent));
        assert.equal(await says(), "light");
        await page.evaluate(() => app.pick("dark"));
        assert.equal(await says(), "dark");
        await page.locator(".tsp-tile", { hasText: "Light" }).click();
        assert.equal(await says(), "light");
        assert.deepEqual(await page.evaluate(() => app.saved), ["dark", "light"]);
      }));

    test("changed props reach the same panel, and it leaves with its page", () =>
      open("/", undefined, async (page) => {
        const seen = await page.evaluate(async () => {
          const has = () => [".tsp-tile", "input[type=range]"].map((what) => !!document.querySelector(what));
          const panel = document.querySelector(".tsp-panel"),
            whole = has();
          app.setSliders(false);
          await soon();
          const less = has();
          app.setSliders(undefined);
          await soon();
          const again = has(),
            same = document.querySelector(".tsp-panel") === panel;
          app.setPage("Notes");
          await soon();
          const left = document.querySelectorAll(".tsp-panel, .tsp-host").length;
          app.stop();
          return { whole, less, again, same, left, after: document.querySelectorAll("[data-themespace]").length };
        });
        assert.deepEqual(seen, { whole: [true, true], less: [true, false], again: [true, true], same: true, left: 0, after: 0 });
      }));
  });
