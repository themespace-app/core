import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { build, transform, type Plugin } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";

const folder = mkdtempSync(join(tmpdir(), "themespace-svelte-"));
type Client = (typeof import("./client"))["client"];
let browser: Browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium-browser" });
});
after(async () => {
  await browser.close();
  rmSync(folder, { recursive: true });
});

/** What an app's own bundler does with a Svelte package. */
const compile = (svelte: string, generate: "client" | "server"): Plugin => ({
  name: "svelte",
  setup(builder) {
    const compiler = createRequire(import.meta.url)(`${svelte}/compiler`) as typeof import("svelte/compiler");
    builder.onLoad({ filter: /\.svelte(\.[jt]s)?$/ }, async ({ path: filename }) => {
      const source = readFileSync(filename, "utf8"),
        options = { filename, generate, dev: true } as const;
      const { js } = filename.endsWith(".svelte")
        ? compiler.compile(source, options)
        : compiler.compileModule(filename.endsWith(".ts") ? (await transform(source, { loader: "ts" })).code : source, options);
      return { contents: js.code };
    });
  },
});

test("both entries share one copy of everything", async () => {
  const text = (path: string) => readFileSync(new URL(`../dist/src/${path}`, import.meta.url), "utf8");
  assert.match(text("index.js"), /from "\.\.\/web\/index\.js"/);
  assert.match(text("space.svelte.js"), /from "\.\.\/web\/index\.js"/);
  const core = await import("@themespace/svelte/core"),
    web = await import("../dist/web/index.js");
  assert.equal(core.createCatalog, web.createCatalog);
});

// The first version that's supported, and the newest.
for (const svelte of ["svelte-first", "svelte"])
  describe(createRequire(import.meta.url)(`${svelte}/package.json`).version, () => {
    let site: Server, address: string, html: string;
    before(async () => {
      const bundle = (entry: "client" | "server") => ({
        entryPoints: [fileURLToPath(new URL(`${entry}.ts`, import.meta.url))],
        bundle: true,
        // Ours has to use the same Svelte as the app.
        alias: { svelte },
        conditions: ["svelte", "development"],
        plugins: [compile(svelte, entry)],
      });
      await build({ ...bundle("server"), platform: "node", format: "cjs", outfile: join(folder, svelte, "server.cjs") });
      await build({ ...bundle("client"), platform: "browser", format: "esm", splitting: true, outdir: join(folder, svelte) });
      const { server } = createRequire(import.meta.url)(join(folder, svelte, "server.cjs")) as typeof import("./server");
      html = server();
      site = createServer((request, response) => {
        const path = new URL(request.url!, "http://x").pathname;
        if (path.endsWith(".js"))
          return response.writeHead(200, { "Content-Type": "text/javascript" }).end(readFileSync(join(folder, svelte, path)));
        response
          .writeHead(200, { "Content-Type": "text/html" })
          .end(`<!doctype html><link rel="icon" href="data:,"><body><div id="app">${path === "/drawn" ? html : ""}</div>`);
      }).listen(0, "127.0.0.1");
      await new Promise((ready) => site.once("listening", ready));
      address = `http://127.0.0.1:${(site.address() as { port: number }).port}`;
    });
    after(() => void site.close());

    async function open(path: string, run: (page: Page) => Promise<void>) {
      const context = await browser.newContext({ colorScheme: "light" }),
        page = await context.newPage(),
        said: string[] = [];
      page.on("pageerror", (error) => said.push(String(error)));
      page.on("console", (one) => ["error", "warning"].includes(one.type()) && said.push(one.text()));
      // tsx keeps the names of functions with a helper that the page lacks.
      await page.addInitScript("globalThis.__name = (run) => run");
      await page.goto(address + path);
      await run(page);
      assert.deepEqual(said, []);
      await context.close();
    }

    test("a server draws an empty box and what people start with", () => {
      assert.match(html, /<output>light system<\/output>/);
      assert.match(html, /<div class="tsp-host"><\/div>/);
    });

    test("the page takes over from the server when the person had picked dark", () =>
      open("/drawn", async (page) => {
        const left = await page.evaluate(async () => {
          await import("/client.js" as string);
          const { currentThemeSpace, stop } = (globalThis as unknown as { client: Client }).client(true);
          const { store } = currentThemeSpace();
          store.set({ ...store.get(), mode: "dark" });
          await stop();
          return document.querySelectorAll("[data-themespace], .tsp-root").length;
        });
        assert.equal(left, 0, "unmounting the app takes everything away");
        await page.reload();
        const seen = await page.evaluate(async () => {
          await import("/client.js" as string);
          const { app } = (globalThis as unknown as { client: Client }).client(true);
          return [
            [...app.mounted],
            document.querySelector("output")!.textContent,
            document.querySelector("img")!.getAttribute("src"),
            document.querySelectorAll(".tsp-tile").length,
          ];
        });
        assert.deepEqual(seen, [["dark"], "dark dark", "data:,dark", 3]);
      }));

    test("props that are left out keep their defaults, and changes reach the same panel", () =>
      open("/", async (page) => {
        const seen = await page.evaluate(async () => {
          await import("/client.js" as string);
          const { app, flushSync } = (globalThis as unknown as { client: Client }).client(false);
          const has = () => [".tsp-tile", "input[type=range]"].map((what) => !!document.querySelector(`.tsp-host ${what}`));
          const change = (to: Partial<typeof app>) => {
            Object.assign(app, to);
            flushSync();
            return new Promise((ready) => setTimeout(ready, 50));
          };
          const panel = document.querySelector(".tsp-panel");
          const whole = has();
          await change({ sliders: false });
          const less = has();
          await change({ sliders: undefined });
          const again = has(),
            same = document.querySelector(".tsp-panel") === panel;
          await change({ page: "Notes" });
          return { whole, less, again, same, left: document.querySelectorAll(".tsp-panel, .tsp-host").length };
        });
        assert.deepEqual(seen, { whole: [true, true], less: [true, false], again: [true, true], same: true, left: 0 });
      }));
  });
