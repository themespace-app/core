import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { after, before, test } from "node:test";
import { chromium, type Browser, type Page } from "playwright-core";

let browser: Browser, server: Server, address: string;
before(async () => {
  server = createServer((request, response) => {
    const path = new URL(request.url!, "http://x").pathname;
    if (path === "/")
      return response
        .writeHead(200, { "Content-Type": "text/html" })
        .end('<!doctype html><link rel="icon" href="data:,"><link rel="stylesheet" href="/styles.css"><body><div id="a"></div><div id="b"></div>');
    try {
      const file = readFileSync(new URL(`../dist${path}`, import.meta.url));
      response.writeHead(200, { "Content-Type": path.endsWith("css") ? "text/css" : "text/javascript" }).end(file);
    } catch {
      response.writeHead(404).end();
    }
  }).listen(0, "127.0.0.1");
  await new Promise((ready) => server.once("listening", ready));
  address = `http://127.0.0.1:${(server.address() as { port: number }).port}`;
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium-browser" });
});
after(async () => {
  await browser.close();
  server.close();
});
async function open(run: (page: Page) => Promise<void>) {
  const page = await browser.newPage(),
    errors: string[] = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("console", (said) => said.type() === "error" && errors.push(said.text()));
  // tsx keeps the names of functions with a helper that the page lacks.
  await page.addInitScript("globalThis.__name = (run) => run");
  await page.goto(address);
  await run(page);
  assert.deepEqual(errors, []);
  await page.close();
}
type Web = typeof import("../src/index");

test("a server can import everything, and holds only what to start with", async () => {
  const web = (await import("../dist/index.js")) as Web;
  await import("../dist/element.js");
  const space = web.createThemeSpace();
  assert.equal(space.store.get().mode, "system");
  assert.notEqual(web.currentThemeSpace(), space, "people on one server don't share a space");
  assert.throws(() => space.panel({} as Element), /in the browser/);
});

test("a space wears its theme without a panel", () =>
  open(async (page) => {
    const accent = await page.evaluate(async () => {
      const { createThemeSpace } = (await import("/index.js" as string)) as Web;
      createThemeSpace();
      return document.documentElement.style.getPropertyValue("--ts-accent");
    });
    assert.match(accent, /^#/);
  }));

test("panels share settings, update and go away", () =>
  open(async (page) => {
    const seen = await page.evaluate(async () => {
      const { createThemeSpace } = (await import("/index.js" as string)) as Web;
      const space = createThemeSpace();
      const [a, b] = ["a", "b"].map((id) => document.getElementById(id)!);
      const first = space.panel(a!, { sliders: false }),
        second = space.panel(b!);
      const tiles = (box: Element) => box.querySelectorAll(".tsp-tile").length;
      const drawn = [tiles(a!), tiles(b!)];
      first.update({ modes: false });
      const changed = [tiles(a!), tiles(b!)];
      first.destroy();
      const left = [a!.childElementCount, tiles(b!)];
      second.destroy();
      space.destroy();
      second.destroy();
      return { drawn, changed, left, after: document.querySelectorAll("[data-themespace], .tsp-root").length };
    });
    assert.deepEqual(seen, { drawn: [3, 3], changed: [0, 3], left: [0, 3], after: 0 });
  }));

test("the panel comes back after a router swaps the body", () =>
  open(async (page) => {
    const drawn = await page.evaluate(async () => {
      const { createThemeSpace } = (await import("/index.js" as string)) as Web;
      const space = createThemeSpace();
      const old = space.panel(document.getElementById("a")!);
      const body = document.createElement("body");
      body.innerHTML = '<div id="next"></div>';
      document.body.replaceWith(body);
      old.destroy();
      space.panel(document.getElementById("next")!);
      return [document.querySelectorAll("#next .tsp-tile").length, document.querySelectorAll("body > [data-themespace]").length];
    });
    assert.deepEqual(drawn, [3, 1]);
  }));

test("the element reads attributes and properties, even ones set before it's defined", () =>
  open(async (page) => {
    const seen = await page.evaluate(async () => {
      const early = document.createElement("themespace-panel") as import("../src/element").ThemeSpacePanel & { modes?: boolean; appName?: string };
      early.modes = false;
      early.setAttribute("sliders", "false");
      document.body.append(early);
      const { currentThemeSpace } = (await import("/index.js" as string)) as Web;
      await import("/element.js" as string);
      const has = (what: string) => !!early.querySelector(what);
      const before = [has(".tsp-tile"), early.props.sliders];
      early.setAttribute("modes", "");
      early.setAttribute("app-name", "Notebook");
      const after = [has(".tsp-tile"), early.appName];
      const accent = currentThemeSpace().store.get().mode;
      early.remove();
      const gone = early.childElementCount;
      document.body.append(early);
      return { before, after, accent, gone, back: has(".tsp-tile") };
    });
    assert.deepEqual(seen, { before: [false, false], after: [true, "Notebook"], accent: "system", gone: 0, back: true });
  }));

test("an element that came first moves to the space the app makes", () =>
  open(async (page) => {
    const seen = await page.evaluate(async () => {
      document.body.append(document.createElement("themespace-panel"));
      await import("/element.js" as string);
      const { createThemeSpace, createCatalog, currentThemeSpace, pick } = (await import("/index.js" as string)) as Web;
      const space = createThemeSpace({ catalog: createCatalog([pick("nord")]) });
      return [
        document.querySelectorAll(".tsp-panel").length,
        document.querySelectorAll("[data-themespace]").length,
        !!document.querySelector('[aria-label="Use Nord for dark"]'),
        currentThemeSpace() === space,
      ];
    });
    assert.deepEqual(seen, [1, 1, true, true]);
  }));

test("the theme and an open editor outlast a router that rewrites the page", () =>
  open(async (page) => {
    await page.evaluate(async () => {
      const { createThemeSpace } = (await import("/index.js" as string)) as Web;
      const { store, panel } = createThemeSpace();
      store.set({ ...store.get(), mode: "dark" });
      panel(document.getElementById("a")!);
    });
    await page.getByRole("button", { name: "Create theme" }).click();
    await page.evaluate(() => {
      const html = document.documentElement;
      html.className = "";
      delete html.dataset.theme;
      document.body.replaceWith(document.createElement("body"));
    });
    assert.ok(await page.getByRole("heading", { name: "Create theme" }).isVisible());
    assert.ok(await page.evaluate(() => document.documentElement.classList.contains("dark")));
  }));

test("a router can't change light or dark, and two spaces don't fight over it", () =>
  open(async (page) => {
    const seen = await page.evaluate(async () => {
      const { createThemeSpace } = (await import("/index.js" as string)) as Web;
      const html = document.documentElement;
      const later = () => new Promise((done) => setTimeout(done, 50));
      const one = createThemeSpace({ storageKey: "one" });
      one.store.set({ ...one.store.get(), mode: "dark" });
      html.dataset.theme = "light";
      html.className = "";
      await later();
      const kept = [html.dataset.theme, html.className];
      const two = createThemeSpace({ storageKey: "two" });
      two.store.set({ ...two.store.get(), mode: "light" });
      let changes = 0;
      new MutationObserver((all) => (changes += all.length)).observe(html, { attributes: true });
      await later();
      return { kept, last: html.dataset.theme, changes };
    });
    assert.deepEqual(seen, { kept: ["dark", "dark"], last: "light", changes: 0 });
  }));
