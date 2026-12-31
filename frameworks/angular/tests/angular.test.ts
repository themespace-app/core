import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";

const folder = mkdtempSync(join(tmpdir(), "themespace-angular-"));
type Client = typeof import("./app");
declare global {
  // What `open` leaves on the page.
  var app: Awaited<ReturnType<Client["client"]>>, kept: boolean, soon: () => Promise<void>;
}
const empty = '<!doctype html><html><head><link rel="icon" href="data:,"></head><body><app-root></app-root></body></html>';
let browser: Browser, site: Server, address: string, drawn: string;

before(async () => {
  const at = (name: string) => fileURLToPath(new URL(name, import.meta.url));
  // The compiler in the page links the package, as the one in an app's build does.
  const shared = { bundle: true, format: "esm", tsconfig: at("../tsconfig.json"), outdir: folder } as const;
  await build({ ...shared, entryPoints: { server: at("app.ts") }, platform: "node", outExtension: { ".js": ".mjs" }, banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' } });
  await build({ ...shared, entryPoints: { app: at("app.ts"), zone: at("../node_modules/zone.js/fesm2015/zone.js") }, platform: "browser", splitting: true });
  const { server } = (await import(join(folder, "server.mjs"))) as Client;
  drawn = await server(empty);
  site = createServer((request, response) => {
    const path = new URL(request.url!, "http://x").pathname;
    if (path.endsWith(".js"))
      return response.writeHead(200, { "Content-Type": "text/javascript" }).end(readFileSync(join(folder, path)));
    response.writeHead(200, { "Content-Type": "text/html" }).end(path === "/drawn" ? drawn : empty);
  }).listen(0, "127.0.0.1");
  await new Promise((ready) => site.once("listening", ready));
  address = `http://127.0.0.1:${(site.address() as { port: number }).port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium-browser" });
});
after(async () => {
  await browser?.close();
  site?.close();
  rmSync(folder, { recursive: true });
});

/** Opens a page and starts the app on it. `saved` is what the browser remembers. */
async function open(path: string, zoneless: boolean, saved: object | undefined, run: (page: Page) => Promise<void>, expected: RegExp[] = []) {
  const context = await browser.newContext({ colorScheme: "light" }),
    page = await context.newPage(),
    said: string[] = [];
  page.on("pageerror", (error) => said.push(String(error)));
  page.on("console", (one) => ["error", "warning"].includes(one.type()) && said.push(one.text()));
  // tsx keeps the names of functions with a helper that the page lacks.
  await page.addInitScript("globalThis.__name = (run) => run; globalThis.soon = () => new Promise((ready) => setTimeout(ready, 50))");
  if (saved) await page.addInitScript((text) => localStorage.setItem("themespace", text), JSON.stringify(saved));
  await page.goto(address + path);
  await page.evaluate(async ([zoneless, drawn]) => {
    const box = document.querySelector(".tsp-host");
    if (!zoneless) await import("/zone.js" as string);
    globalThis.app = await ((await import("/app.js" as string)) as Client).client(zoneless!, drawn!);
    await soon();
    globalThis.kept = box === document.querySelector(".tsp-host");
  }, [zoneless, path.startsWith("/drawn")]);
  await run(page);
  assert.equal(said.length, expected.length, said.join());
  for (const [at, one] of expected.entries()) assert.match(said[at]!, one);
  await context.close();
}

test("both entries share one copy of everything", async () => {
  const core = await import("../dist/web/core.js"),
    web = await import("../dist/web/index.js");
  assert.equal(core.createCatalog, web.createCatalog);
  assert.match(readFileSync(new URL("../dist/fesm2022/themespace-angular.mjs", import.meta.url), "utf8"), /from "\.\.\/web\/index\.js"/);
});

test("a server draws an empty box, what people start with, and the script that puts the theme on", () => {
  assert.match(drawn, /<output[^>]* class="light"[^>]*>system</);
  assert.match(drawn, /<themespace-appearance-panel[^>]* class="tsp-host"[^>]*><\/themespace-appearance-panel>/);
  assert.match(drawn, /<head><script>[^<]*localStorage/);
});

test("an app that's always busy hears of it too", () =>
  open("/drawn?busy", false, { mode: "dark" }, async (page) => {
    const says = () => page.evaluate(() => document.querySelector("output")!.className);
    assert.equal(await says(), "light");
    await page.waitForTimeout(10_200);
    assert.equal(await says(), "dark");
    // Angular says that such an app keeps it from finishing.
  }, [/NG0506/]));

for (const zoneless of [true, false])
  describe(zoneless ? "without zone.js" : "with zone.js", () => {
    test("the page takes over from the server when the person had picked dark", () =>
      open("/drawn", zoneless, { mode: "dark" }, async (page) => {
        const seen = await page.evaluate(() => ({
          kept,
          says: [document.querySelector("output")!.className, document.querySelector("output")!.textContent, document.querySelector("b")!.className],
          panels: document.querySelectorAll(".tsp-host .tsp-panel").length,
        }));
        assert.deepEqual(seen, { kept: true, says: ["dark", "dark", "dark"], panels: 1 });
      }));

    test("the app changes the settings, and hears when the person does", () =>
      open("/", zoneless, undefined, async (page) => {
        const says = () =>
          page.evaluate(async () => (await soon(), [document.querySelector("output")!.className, document.querySelector("p")!.textContent!.trim()]));
        assert.deepEqual(await says(), ["light", ""]);
        await page.evaluate(() => app.app.theme.setSettings({ ...app.app.theme.settings(), mode: "dark" }));
        assert.equal((await says())[0], "dark");
        await page.locator(".tsp-tile", { hasText: "Light" }).click();
        assert.deepEqual(await says(), ["light", "dark light"]);
      }));

    test("changed inputs reach the same panel, and it leaves with its page", () =>
      open("/", zoneless, undefined, async (page) => {
        const seen = await page.evaluate(async () => {
          const has = () => [".tsp-tile", "input[type=range]"].map((what) => !!document.querySelector(what));
          const panel = document.querySelector(".tsp-panel"),
            whole = has();
          app.app.sliders.set(false);
          await soon();
          const less = has();
          app.app.sliders.set(undefined);
          await soon();
          const again = has(),
            same = document.querySelector(".tsp-panel") === panel;
          app.app.page.set("Notes");
          await soon();
          const left = document.querySelectorAll(".tsp-panel, .tsp-host").length;
          app.stop();
          return { whole, less, again, same, left, after: document.querySelectorAll("[data-themespace]").length };
        });
        assert.deepEqual(seen, { whole: [true, true], less: [true, false], again: [true, true], same: true, left: 0, after: 0 });
      }));
  });
