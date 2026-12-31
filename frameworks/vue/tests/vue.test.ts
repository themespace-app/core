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

const folder = mkdtempSync(join(tmpdir(), "themespace-vue-"));
type Client = (typeof import("./app"))["client"];
let browser: Browser;
before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium-browser" });
});
after(async () => {
  await browser.close();
  rmSync(folder, { recursive: true });
});

test("both entries share one copy of everything", async () => {
  const vue = await import("../dist/index.js"),
    core = await import("../dist/core.js"),
    web = await import("../dist/web/index.js");
  assert.equal(vue.currentThemeSpace, web.currentThemeSpace);
  assert.equal(core.createCatalog, web.createCatalog);
});

// The first version that's supported, and the newest.
for (const vue of ["vue-first", "vue"])
  describe(createRequire(import.meta.url)(`${vue}/package.json`).version, () => {
    let site: Server, address: string, html: string;
    before(async () => {
      const shared = {
        entryPoints: [fileURLToPath(new URL("app.ts", import.meta.url))],
        bundle: true,
        // Ours has to use the same Vue as the app.
        alias: { vue },
        define: {
          "process.env.NODE_ENV": '"development"',
          __VUE_OPTIONS_API__: "true",
          __VUE_PROD_DEVTOOLS__: "false",
          __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "true",
        },
      };
      await build({ ...shared, platform: "node", format: "cjs", outfile: join(folder, vue, "server.cjs") });
      await build({ ...shared, platform: "browser", format: "esm", splitting: true, outdir: join(folder, vue) });
      const { server } = createRequire(import.meta.url)(join(folder, vue, "server.cjs")) as typeof import("./app");
      html = await server();
      site = createServer((request, response) => {
        const path = new URL(request.url!, "http://x").pathname;
        if (path.endsWith(".js"))
          return response.writeHead(200, { "Content-Type": "text/javascript" }).end(readFileSync(join(folder, vue, path)));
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
      assert.match(html, /<output class="light">light system<\/output>/);
      assert.match(html, /<div class="tsp-host mine"><\/div>/);
    });

    test("the page takes over from the server when the person had picked dark", () =>
      open("/drawn", async (page) => {
        const seen = await page.evaluate(async () => {
          await import("/app.js" as string);
          const run = (globalThis as unknown as { client: Client }).client;
          const first = run(false);
          const { store } = first.currentThemeSpace();
          store.set({ ...store.get(), mode: "dark" });
          first.app.unmount();
          return document.querySelectorAll("[data-themespace], .tsp-root").length;
        });
        assert.equal(seen, 0, "unmounting the app takes everything away");
        await page.reload();
        const [early, now, tiles] = await page.evaluate(async () => {
          await import("/app.js" as string);
          const { early, nextTick } = (globalThis as unknown as { client: Client }).client(true);
          await nextTick();
          return [early[0], document.querySelector("output")!.outerHTML, document.querySelectorAll(".tsp-tile").length];
        });
        assert.equal(early, "light");
        assert.equal(now, '<output class="dark">dark dark</output>');
        assert.equal(tiles, 3);
      }));

    test("a page no server drew reads the person's choice at once", () =>
      open("/", async (page) => {
        const early = await page.evaluate(async () => {
          await import("/app.js" as string);
          const run = (globalThis as unknown as { client: Client }).client;
          const first = run(false);
          const { store } = first.currentThemeSpace();
          store.set({ ...store.get(), mode: "dark" });
          first.app.unmount();
          return run(false).early;
        });
        assert.deepEqual(early, ["light", "dark"]);
      }));

    test("props that are left out keep their defaults, and changes reach the same panel", () =>
      open("/", async (page) => {
        const seen = await page.evaluate(async () => {
          await import("/app.js" as string);
          const { sliders, page, nextTick } = (globalThis as unknown as { client: Client }).client(false);
          const has = () => [".tsp-tile", "input[type=range]"].map((what) => !!document.querySelector(`.mine ${what}`));
          const frame = () => new Promise((ready) => setTimeout(ready, 50));
          const panel = document.querySelector(".tsp-panel");
          const whole = has();
          sliders.value = false;
          await nextTick();
          await frame();
          const less = has();
          sliders.value = undefined;
          await nextTick();
          await frame();
          const again = has(),
            same = document.querySelector(".tsp-panel") === panel;
          page.value = "Notes";
          await nextTick();
          await frame();
          return { whole, less, again, same, left: document.querySelectorAll(".tsp-panel, .tsp-host").length };
        });
        assert.deepEqual(seen, { whole: [true, true], less: [true, false], again: [true, true], same: true, left: 0 });
      }));
  });
