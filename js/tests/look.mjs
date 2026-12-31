/**
 * Drives the built panel in Chromium, as someone would, and saves pictures:
 *   npm run look -- <folder>
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { chromium } from "playwright-core";
import { presets } from "../../lib/theme.ts";

const folder = process.argv[2] ?? "look";
mkdirSync(folder, { recursive: true });
const published = ["Harbour", "Lantern"].map((name, i) => ({
  code: ["KQMXHTZR", "KQMXHTZS"][i],
  theme: { ...structuredClone(presets[i ? 11 : 7]), id: name.toLowerCase(), name, author: "Ada" },
}));
const secret = { code: "BCDFGHJK", theme: { ...structuredClone(presets[8]), id: "secret", name: "Secret", author: "Ada" } };
const publishedId = "0b9f2c4e-1111-4222-8333-444455556666";
let broken = false,
  approve = false,
  asks = 0;
const asked = [];
const site = createServer((request, response) => {
  asked.push(request.url);
  const url = new URL(request.url, "http://x");
  const send = (status, body) =>
    response
      .writeHead(status, { "Access-Control-Allow-Origin": "*", "Content-Type": "application/json" })
      .end(JSON.stringify(body));
  const signedIn = request.headers.authorization === "Bearer secret";
  if (broken) return send(503, {});
  // Signing in with a code. The second ask is answered yes.
  const apps = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, DELETE" };
  if (request.method === "OPTIONS") return response.writeHead(204, apps).end();
  if (url.pathname === "/api/auth/device/code") {
    asks = 0;
    return send(200, { device_code: "d", user_code: "WDJBMJHT", verification_uri_complete: `http://${request.headers.host}/device?user_code=WDJBMJHT`, expires_in: 600, interval: 1 });
  }
  if (url.pathname === "/api/auth/device/token")
    return approve && ++asks > 1 ? send(200, { access_token: "secret" }) : send(400, { error: "authorization_pending" });
  if (url.pathname === "/api/session") return send(200, { user: { id: "a", displayName: "Ada Lovelace" }, ok: true });
  if (url.pathname === "/api/library")
    return signedIn ? send(200, { items: [{ kind: "theme", item: secret.theme, sharing: { code: secret.code, access: "private" } }] }) : send(401, {});
  if (url.pathname === "/api/codes/BCDFGHJK" && signedIn) return send(200, { ...secret, access: "private" });
  if (url.pathname === `/api/themes/${publishedId}`) return send(200, published[1]);
  const found = published.find((p) => url.pathname.endsWith(p.code));
  if (url.pathname === "/api/themes")
    return setTimeout(() => send(200, { themes: published.filter((p) => p.theme.name.toLowerCase().includes(url.searchParams.get("q") ?? "")) }), 400);
  return found ? send(200, found) : send(404, {});
}).listen(0, "127.0.0.1");
const demo = spawn(process.execPath, ["demo/serve.mjs"], { env: { ...process.env, PORT: "0" }, stdio: ["ignore", "pipe", "inherit"] });
const address = await new Promise((ready) => demo.stdout.once("data", (text) => ready(String(text).trim())));
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium-browser" });
const server = `http://127.0.0.1:${site.address().port}`;

try {
  for (const [scheme, width] of [["light", 1100], ["dark", 1100], ["light", 375], ["dark", 375]]) {
    const context = await browser.newContext({ viewport: { width, height: 800 }, colorScheme: scheme, hasTouch: true });
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const page = await context.newPage();
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    page.on("console", (m) => m.type() === "error" && !/503|40[014]/.test(m.text()) && errors.push(m.text()));
    let shots = 0;
    const shot = async (name, whole = false) => {
      await page.waitForTimeout(350);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0, `${name} is too wide`);
      await page.screenshot({ path: `${folder}/${scheme}-${width}-${String(++shots).padStart(2, "0")}-${name}.png`, fullPage: whole });
    };
    const button = (name) => page.getByRole("button", { name, exact: true });
    const item = (name) => page.getByRole("menuitem", { name, exact: true });
    const says = (text) => page.getByRole("status").filter({ hasText: text }).first().waitFor();
    const variable = (name) => page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
    const focused = () => page.evaluate(() => document.activeElement.getAttribute("aria-label") ?? document.activeElement.textContent.trim());
    const pasted = () => page.evaluate(() => navigator.clipboard.readText());
    const go = async (name) => page.getByRole("navigation").getByRole("button", { name, exact: true }).click();
    const box = (locator) => locator.boundingBox();
    const near = (a, b, why) => assert.ok(Math.abs(a - b) <= 1, `${why}: ${a}, not ${b}`);
    // Each way to import has a page of its own.
    const way = (name) => page.getByRole("group", { name: "How to import" }).getByRole("button", { name }).click();
    const themeCode = page.getByLabel("Theme codes or links", { exact: true });
    const wait = (ms = 350) => page.waitForTimeout(ms);
    /** Nothing in a scrolling or clipped box is cut off by the window. */
    const inWindow = async (locator, why) => {
      const b = await box(locator);
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= 800, `${why} is outside the window: ${JSON.stringify(b)}`);
    };

    // ---- An app as it is without choosing anything: offline.
    asked.length = 0;
    await page.goto(`${address}/?server=${server}`);
    await go("Appearance").catch(() => {});
    await button("Add theme").waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), scheme);
    assert.equal(await page.getByLabel("Contrast").isVisible(), false, "Interface is closed");
    await shot("main", true);

    // A circle changes one half, a card both.
    await button("Use Afterglow for dark").click();
    await button("Use Tideline for light").click();
    await page.getByText("Interface", { exact: true }).click();
    await page.getByLabel("Contrast").fill("120");
    await button("Reset contrast").waitFor();
    await shot("interface", true);
    const worn = await variable("--background");
    await page.reload();
    assert.equal(await variable("--background"), worn, "it's remembered");
    const early = await context.newPage();
    await early.route("**/app.js", (route) => route.abort());
    await early.goto(address);
    assert.equal(await early.evaluate(() => document.documentElement.style.getPropertyValue("--background")), worn, "before the app runs");
    // Another tab follows.
    await early.unroute("**/app.js");
    await early.goto(address);
    await page.getByRole("radio", { name: scheme === "dark" ? "Light" : "Dark" }).check();
    await early.waitForFunction((was) => document.documentElement.dataset.theme !== was, scheme);
    await page.getByRole("radio", { name: "System" }).check();
    await early.close();

    // Sharing, from the keyboard. There's no link to copy offline.
    await button("Share Matcha").focus();
    await page.keyboard.press("Enter");
    await item("Copy theme code").waitFor();
    assert.equal(await item("Copy link").count(), 0);
    await shot("share");
    await page.keyboard.press("Escape");
    assert.equal(await item("Copy as JSON").isVisible(), false);
    assert.equal(await focused(), "Share Matcha");
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.activeElement.textContent === "Copy theme code");
    await page.keyboard.press("Enter");
    await says("Copied TSQMT");
    assert.equal(await pasted(), "TSQMT");

    // ---- Making one: in the corner, over every page.
    await button("Create theme").click();
    const editor = page.getByRole("dialog", { name: "Create theme" });
    await editor.waitFor();
    assert.equal(await focused(), "Create theme");
    const corner = await box(editor);
    near(corner.x + corner.width, width - 16 - (await page.evaluate(() => innerWidth - document.documentElement.clientWidth)), "its right edge");
    near(corner.y + corner.height, 784, "its bottom edge");
    await shot("editor");
    await page.getByLabel("Name").fill("");
    await button("Save theme").click();
    await says("Give the theme a name.");
    await shot("editor-problem");
    await page.getByLabel("Name").fill("My blossom");
    assert.equal(await page.getByText("Give the theme a name.").count(), 0, "the problem is gone once it's fixed");
    const saved = await page.evaluate(() => localStorage.themespace);
    await page.getByLabel("Accent code").fill("#d6336c");
    assert.equal(await variable("--ts-accent"), "#d6336c", "the app wears it");
    assert.equal(await page.evaluate(() => localStorage.themespace), saved, "and nothing is saved");
    await page.getByRole("switch", { name: "Advanced" }).check();
    await page.getByLabel("Keywords code").waitFor();
    await shot("editor-advanced");
    // It stays as the person looks around the app.
    await go("Notes");
    await page.getByRole("heading", { name: "Book club" }).waitFor();
    assert.equal(await page.getByLabel("Name").inputValue(), "My blossom");

    // Dragging stays in the window.
    const bar = await box(editor.getByRole("heading", { name: "Create theme" }));
    await page.mouse.move(bar.x + 20, bar.y + 10);
    await page.mouse.down();
    await page.mouse.move(bar.x - 180, bar.y - 60, { steps: 4 });
    await page.mouse.up();
    if (width > 600) near((await box(editor)).x, corner.x - 200, "dragged");
    await page.mouse.move(bar.x, bar.y);
    await inWindow(editor, "the dragged editor");
    await shot("dragged");

    // Minimized, it's a circle in the corner, wherever the editor was.
    await button("Minimize").click();
    const brush = button("Open theme editor");
    await brush.waitFor();
    await page.mouse.move(5, 790);
    await wait();
    const pill = page.locator(".tsp-pill");
    let at = await box(pill);
    near(at.height, 56, "the circle");
    near(at.y + at.height, 784, "its bottom");
    assert.equal(await editor.count(), 0, "the editor is out of reach");
    assert.equal(await variable("--ts-accent"), "#d6336c");
    await page.keyboard.press("Shift+Tab");
    await page.evaluate(() => document.activeElement.blur());
    await wait();
    await shot("circle");
    // The pointer stretches it, and names the button under it.
    await brush.hover();
    await wait();
    at = await box(pill);
    near(at.height, 56 + 14 + 32 * 4, "stretched");
    near(at.y + at.height, 784, "its bottom stays");
    await button("Expand").hover();
    assert.deepEqual(await page.locator(".tsp-tag").allTextContents(), ["Expand"]);
    const [tag, spot] = [await box(page.locator(".tsp-tag")), await box(button("Expand"))];
    near(tag.y + tag.height / 2, spot.y + spot.height / 2, "the name is beside its button");
    await shot("pill-hover");
    await page.mouse.move(5, 790);
    await wait(500);
    near((await box(pill)).height, 56, "it settles");
    // A tap stretches it, and one elsewhere settles it.
    const middle = await box(brush);
    const tap = (x, y) => page.touchscreen.tap(x, y);
    await tap(middle.x + 28, middle.y + 28);
    await wait();
    near((await box(pill)).height, 198, "tapped");
    assert.equal(await page.locator(".tsp-tag").count(), 4);
    await shot("pill-tap");
    await tap(20, 780);
    await wait(500);
    near((await box(pill)).height, 56, "tapped away");
    await tap(middle.x + 28, middle.y + 28);
    await wait();
    await tap(middle.x + 28, middle.y + 28);
    await editor.waitFor();
    // The keyboard reaches every button.
    await button("Minimize").focus();
    await page.keyboard.press("Enter");
    await brush.waitFor();
    assert.equal(await focused(), "Open theme editor");
    await page.keyboard.press("Tab");
    assert.equal(await focused(), "Open");
    await shot("pill-keyboard");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");

    // Over the whole window.
    await page.getByText("Weekly notes").waitFor();
    assert.equal(await focused(), "Create theme");
    const full = await box(editor);
    assert.ok(full.x <= 0 && full.y <= 0 && full.width >= width - 16 && full.height >= 799, "it covers the app");
    await shot("full");
    await button("Save theme").focus();
    await page.keyboard.press("Tab");
    assert.equal(await focused(), "Inspect", "the keyboard stays in it");

    // Pointing at the app finds a color.
    await button("Inspect").click();
    await page.getByText("Click something to find its color").waitFor();
    await page.locator(".tsp-face").waitFor({ state: "attached" });
    await button("Minimize").click();
    await wait();
    const point = async (locator, dx = 0.5, dy = 0.5) => {
      const b = await box(locator);
      await page.mouse.move(b.x + b.width * dx, b.y + b.height * dy);
    };
    const named = page.locator(".tsp-picking > span");
    for (const [what, name, ...where] of [
      [page.getByRole("button", { name: "New note" }), "Main buttons", 0.06],
      [page.getByRole("heading", { name: "Book club" }), "Text", 0.03],
      [page.locator("article").first(), "Panels", 0.5, 0.06],
      [page.locator("article").first(), "Borders", 0.5, 0.017],
      [page.getByLabel("Search notes"), "Text fields", 0.5, 0.2],
      [page.locator("article small").first(), "Quiet text", 0.02],
      [page.locator(".done"), "Success", 0.02],
    ]) {
      await point(what, ...where);
      await named.waitFor();
      assert.equal(await named.textContent(), name);
      await inWindow(named, "the color's name");
    }
    await point(page.getByRole("button", { name: "New note" }), 0.06);
    await shot("inspecting");
    await page.mouse.down();
    await page.mouse.up();
    await editor.waitFor();
    await page.getByText(/^Main buttons · \d+ use/).waitFor();
    await wait(600);
    const row = page.locator('[data-shade="accentFill"]');
    assert.equal(await row.getAttribute("data-selected"), "true");
    await inWindow(row, "the color's row");
    await shot("found");
    await editor.getByRole("button", { name: "Panels", exact: true }).click();
    await page.getByText(/^Panels · \d+ uses$/).waitFor();
    assert.ok((await page.locator(".tsp-marks > i").count()) >= 3);
    await shot("where-used");
    await button("Inspect").click();
    await page.keyboard.press("Escape");
    assert.equal(await page.locator(".tsp-picking").count(), 0, "Escape stops it");

    await button("Save theme").click();
    await editor.waitFor({ state: "detached" });
    assert.equal(await variable("--ts-accent"), "#d6336c");
    await go("Appearance");
    // Closing one puts the old theme back.
    await button("Edit My blossom").click();
    await page.getByLabel("Accent code").fill("#00aa00");
    await button("Close").click();
    assert.equal(await variable("--ts-accent"), "#d6336c");

    // ---- Adding one, with nothing but what's in the app.
    await button("Add theme").click();
    const adding = page.getByRole("dialog", { name: "Add a theme" });
    await adding.waitFor();
    await inWindow(adding, "the window");
    await page.getByRole("button", { name: /^Show more/ }).waitFor();
    await page.getByText("By Filip Janevski").waitFor();
    await shot("all");
    const there = (name) => adding.getByRole("button", { name, exact: true });
    const names = () => adding.locator(".tsp-use").allTextContents();
    // A star keeps a theme, and one that loses it stays until the tab opens again.
    await there("Favorites").click();
    await says("No favorites yet");
    await there("All").click();
    for (const name of ["Favorite Nord", "Favorite Matcha"]) await there(name).click();
    await there("Favorites").click();
    assert.deepEqual(await names(), ["Matcha", "Nord"]);
    assert.ok((await page.evaluate(() => localStorage.themespace)).includes('"favorites":["matcha","nord"]'));
    await shot("favorites");
    await there("Favorite Matcha").click();
    assert.equal(await there("Favorite Matcha").getAttribute("aria-pressed"), "false");
    await there("In use").click();
    assert.deepEqual(await names(), ["My blossom"]);
    await there("Favorites").click();
    assert.deepEqual(await names(), ["Nord"]);
    // Collections, and light or dark at the end.
    await there("Collections").click();
    assert.equal((await names())[0], "Classics");
    assert.equal(await there("Community").count(), 0, "it's online");
    await shot("collections");
    await there("Gruvbox").click();
    await shot("collection");
    await there("Light or dark: All").click();
    await shot("side-menu");
    await page.getByRole("menuitemradio", { name: "Light", exact: true }).click();
    await there("All collections").click();
    assert.ok(!(await names()).includes("Black Metal"), "those are all dark");
    await page.getByLabel("Search themes").fill("nord");
    assert.equal(await there("All").getAttribute("aria-pressed"), "true", "a search is for themes");
    await there("Light or dark: Light").click();
    await page.getByRole("menuitemradio", { name: "All", exact: true }).click();
    await page.getByLabel("Search themes").fill("no such");
    await says("No themes found");
    await page.getByLabel("Search themes").fill("");
    await button("Mine").click();
    await adding.getByRole("button", { name: "My blossom", exact: true }).waitFor();
    await shot("mine");
    await button("Import").click();
    assert.equal(await themeCode.count(), 0, "a code needs ThemeSpace");
    for (const wrong of ["hello", "kqmx-htzr", "https://themespace.app/themes/SHJLK"]) {
      await way("JSON");
      await page.getByLabel("Theme JSON").fill(wrong);
      await button("Import").click();
      await says("That isn't a theme's JSON.");
    }
    await shot("import-wrong");
    await way("JSON");
    await page.getByLabel("Theme JSON").fill(JSON.stringify({ ...presets[9], id: "pasted", name: "Pasted" }));
    await shot("import-json");
    await button("Import").click();
    // The app wears it, and nothing is saved until it's kept.
    const tried = page.getByRole("region", { name: "Trying Pasted" });
    await tried.waitFor();
    assert.equal(await page.getByRole("dialog").count(), 0);
    const [ownAccent, own] = [await variable("--ts-accent"), await page.evaluate(() => localStorage.themespace)];
    assert.notEqual(ownAccent, "#d6336c");
    assert.ok(!own.includes("Pasted"));
    await inWindow(tried, "the trying bar");
    await shot("trying");
    await go("Notes");
    await page.getByRole("heading", { name: "Book club" }).waitFor();
    await shot("trying-notes");
    await page.keyboard.press("Tab");
    await go("Appearance");
    await button("Go back").click();
    assert.equal(await tried.count(), 0);
    assert.equal(await variable("--ts-accent"), "#d6336c", "it's as it was");
    // Making one goes first, and isn't lost to trying another.
    const paste = async () => {
      await button("Add theme").click();
      await button("Import").click();
      await way("JSON");
      await page.getByLabel("Theme JSON").fill(JSON.stringify({ ...presets[9], id: "pasted", name: "Pasted" }));
      await button("Import").click();
    };
    if (width > 600) {
      await button("Create theme").click();
      await paste();
      await says("Save or close the theme you're making first.");
      await page.getByRole("dialog", { name: "Import themes" }).getByRole("button", { name: "Close" }).click();
      await button("Close").click();
    }
    await paste();
    await tried.waitFor();
    await page.keyboard.press("Tab");
    assert.equal(await focused(), "Go back", "the bar is next for the keyboard");
    await button("Keep").click();
    await says("Now using Pasted.");
    assert.equal(await variable("--ts-accent"), ownAccent);
    assert.ok((await page.evaluate(() => localStorage.themespace)).includes("Pasted"));
    await button("Remove Pasted").click();
    await shot("remove");
    await item("Remove theme").click();
    await says("Removed Pasted.");
    // Escape and the shade close it.
    await button("Add theme").click();
    await page.keyboard.press("Escape");
    assert.equal(await page.getByRole("dialog").count(), 0);
    await button("Add theme").click();
    await page.mouse.click(3, 3);
    assert.equal(await page.getByRole("dialog").count(), 0);

    // Every theme in one file.
    await button("Export or import themes").click();
    await shot("file-menu");
    const [download] = await Promise.all([page.waitForEvent("download"), item("Export your themes").click()]);
    const file = await download.path();
    assert.equal(JSON.parse(readFileSync(file, "utf8")).themes[0].theme.name, "My blossom");
    await says("Exported your 1 theme to themes.json.");
    await button("Remove My blossom").click();
    await item("Remove theme").click();
    await button("Export or import themes").click();
    // The same page as from "Add theme", not a file window.
    await item("Import themes").click();
    await page.getByRole("dialog", { name: "Import themes" }).waitFor();
    const choose = async (files) => {
      await way("Files");
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), button("Choose files").click()]);
      await chooser.setFiles(files);
    };
    await choose(file);
    await page.getByRole("region", { name: "Trying My blossom" }).waitFor();
    await button("Keep").click();
    await says("Now using My blossom.");
    // Many at once show first, to choose from.
    const called = (name) => ({ ...presets[9], id: name.toLowerCase(), name });
    const json = (name, value) => ({ name, mimeType: "application/json", buffer: Buffer.from(JSON.stringify(value)) });
    await button("Export or import themes").click();
    await item("Import themes").click();
    await choose([json("a.json", called("Alder")), json("b.json", [called("Birch"), called("Cedar")]), json("c.json", {})]);
    await says("c.json: ");
    await page.getByRole("checkbox", { name: "All 3 themes" }).waitFor();
    assert.ok(!(await page.evaluate(() => localStorage.themespace)).includes("Alder"), "nothing is kept yet");
    await page.getByRole("checkbox", { name: /^Birch/ }).uncheck();
    await shot("import-several");
    await button("Add 2 themes").click();
    await says("Added 2 themes.");
    const kept = await page.evaluate(() => localStorage.themespace);
    assert.ok(kept.includes("Alder") && kept.includes("Cedar") && !kept.includes("Birch"));
    for (const name of ["Alder", "Cedar"]) {
      await button(`Remove ${name}`).click();
      await item("Remove theme").click();
    }
    assert.deepEqual(asked, [], "an offline app asks nothing");

    // ---- With ThemeSpace.
    await page.goto(`${address}/?online&server=${server}`);
    await go("Appearance");
    await button("Share My blossom").click();
    await item("Upload to ThemeSpace").waitFor();
    await page.keyboard.press("Escape");
    await button("Share Matcha").click();
    await item("Copy link").click();
    assert.equal(await pasted(), `${server}/themes/TSQMT`);
    await button("Add theme").click();
    await button("Collections").click();
    await shot("collections-online");
    assert.deepEqual(asked, [], "nothing is asked early");
    broken = true;
    await button("Community").click();
    await says("couldn't answer");
    await shot("community-failed");
    broken = false;
    await button("Try again").click();
    await says("Loading");
    await button("Use Lantern for dark").waitFor();
    await shot("community");
    await button("Use Lantern for dark").click();
    await button("Import").click();
    await themeCode.fill("hello");
    await button("Import").click();
    await says("That isn't a theme code");
    await themeCode.fill("bbbb-bbbb");
    await button("Import").click();
    await says("No shared theme has the code BBBB-BBBB.");
    // Several at once, pasted as a list, with one that's private.
    await page.evaluate(() => navigator.clipboard.writeText("kqmx-htzr\nkqmx-htzs\nbcdf-ghjk\n"));
    await themeCode.fill("");
    await themeCode.press("ControlOrMeta+v");
    const field = (n) => page.getByLabel(`Theme codes or links ${n}`);
    assert.equal(await themeCode.inputValue(), "KQMX-HTZR");
    assert.equal(await field(2).inputValue(), "KQMX-HTZS");
    assert.equal(await field(3).inputValue(), "BCDF-GHJK");
    const size = () => page.locator(".tsp-importing").evaluate((el) => el.offsetHeight);
    const height = await size();
    await shot("import-pasted");
    await field(3).press("Enter");
    await page.getByRole("checkbox", { name: "All 2 themes" }).waitFor();
    await says("No shared theme has the code BCDF-GHJK.");
    await page.getByText("If it's one of your private themes, sign in to add it.").waitFor();
    assert.equal(await size(), height, "the window keeps its size");
    await shot("import-several-codes");
    await button("Choose another").click();
    await button("Remove code 3").click();
    await button("Remove code 2").click();
    // Or a field for each, typed without capitals or a dash.
    await themeCode.fill("");
    assert.ok(await button("Add another code").isDisabled(), "the first is still empty");
    await themeCode.pressSequentially("kqmxhtzrbb");
    assert.equal(await themeCode.inputValue(), "KQMX-HTZR");
    await themeCode.press("Home");
    await page.keyboard.press("Delete");
    await page.keyboard.type("k");
    assert.equal(await themeCode.inputValue(), "KQMX-HTZR", "the caret stays where they type");
    await button("Add another code").click();
    await page.keyboard.type("kqmxhtzs");
    assert.equal(await field(2).inputValue(), "KQMX-HTZS");
    await button("Add another code").click();
    assert.equal(await size(), height, "the window keeps its size");
    await button("Remove code 3").click();
    const tops = await page.locator(".tsp-importing > .tsp-end button").evaluateAll((all) =>
      all.map((button) => button.offsetTop),
    );
    assert.equal(new Set(tops).size, 1, "its buttons fit on one row");
    await shot("import-codes");
    await button("Import").click();
    await page.getByRole("checkbox", { name: "All 2 themes" }).waitFor();
    await button("Choose another").click();
    await way("Files");
    assert.equal(await button("Import").count(), 0, "files come in as they're chosen");
    await shot("import-files");
    await way("JSON");
    await page.getByLabel("Theme JSON", { exact: true }).fill(JSON.stringify(called("Alder")));
    await button("Add another JSON").click();
    await page.keyboard.insertText(JSON.stringify(called("Birch")));
    await shot("import-json");
    await button("Import").click();
    await page.getByRole("checkbox", { name: "All 2 themes" }).waitFor();
    await button("Choose another").click();
    await button("Back").click();
    await button("Import").click();
    // A private one opens once its owner has signed in.
    await themeCode.fill("bcdf-ghjk");
    await button("Import").click();
    await page.getByText("If it's one of your private themes, sign in to add it.").waitFor();
    await shot("import-private");
    approve = true;
    await button("Sign in").click();
    // What a code holds shows before the app wears it.
    await button("Try it").waitFor();
    await page.getByText("Secret", { exact: true }).waitFor();
    await shot("import-found");
    await button("Add", { exact: true }).click();
    await says("Now using Secret.");
    await button("Share Secret").click();
    assert.equal(await item("Copy link").count(), 0, "a private theme has no link to share");
    await item("Copy theme code").click();
    await says("Copied BCDF-GHJK");
    await button("Add theme").click();
    await button("Import").click();
    await themeCode.fill(`https://themespace.app/themes/${publishedId}`);
    await button("Import").click();
    await button("Choose another").click();
    await themeCode.waitFor();
    await button("Import").click();
    await button("Try it").click();
    await page.getByRole("region", { name: "Trying Lantern" }).waitFor();
    await button("Keep").click();
    await says("Now using Lantern.");

    // ---- The hub, which this page can't reach. One is made up for a page that can.
    assert.equal(await page.getByText("ThemeSpace Hub").count(), 0);
    const inApp = await context.newPage();
    await context.route("https://themespace.app/**", (route) => route.fulfill({ body: "" }));
    await inApp.addInitScript(() => {
      window.themespaceHub = async (request) => {
        const { do: what, on } = JSON.parse(request);
        const hub = (window.madeUp ??= { mark: "1", on: true, hasHub: true, text: "Your themes, in all your apps", clashes: [{ id: "rose", name: "Rose" }] });
        if (what === "open") return JSON.stringify({ opened: false });
        if (what === "turn") Object.assign(hub, { on, text: "Off. This app keeps to its own themes.", clashes: [] });
        if (what === "settle") hub.clashes = [];
        return JSON.stringify({ settings: null, waiting: null, problem: null, ...hub });
      };
    });
    await inApp.goto(address);
    await inApp.getByRole("button", { name: "Appearance", exact: true }).click();
    const hubRow = inApp.getByRole("region", { name: "ThemeSpace Hub" }),
      on = hubRow.getByRole("switch", { name: "ThemeSpace Hub" });
    await hubRow.scrollIntoViewIfNeeded();
    assert.ok(await on.isChecked());
    await inApp.screenshot({ path: `${folder}/${scheme}-${width}-hub-clash.png` });
    await hubRow.getByRole("button", { name: "Keep this app's" }).click();
    await hubRow.getByText("Rose").waitFor({ state: "detached" });
    const [hubPage] = await Promise.all([context.waitForEvent("page"), hubRow.getByRole("button", { name: "Open hub" }).click()]);
    assert.equal(hubPage.url(), "https://themespace.app/hub");
    await hubPage.close();
    await inApp.screenshot({ path: `${folder}/${scheme}-${width}-hub.png` });
    await on.click();
    await hubRow.getByText("Off. This app keeps to its own themes.").waitFor();
    assert.ok(!(await on.isChecked()));
    await inApp.close();

    // ---- Someone signs in, the same on a website as in a desktop app.
    await button("Remove Secret").click();
    await item("Remove theme").click();
    await button("Account").click();
    await item("Sign out").click();
    await button("Account").click();
    await shot("account-menu");
    approve = false;
    const [opened] = await Promise.all([context.waitForEvent("page"), item("Sign in to ThemeSpace").click()]);
    assert.match(opened.url(), /\/device\?user_code=WDJBMJHT$/);
    await opened.close();
    await page.getByText("WDJB-MJHT").waitFor();
    await shot("signing-in");
    await button("Copy link").click();
    assert.match(await pasted(), /\/device\?user_code=WDJBMJHT$/);
    await button("Cancel").click();
    assert.equal(await page.getByText("WDJB-MJHT").count(), 0);
    approve = true;
    await button("Add theme").click();
    await button("Mine").click();
    await shot("mine-signed-out");
    await button("Sign in").click();
    await page.getByText("WDJB-MJHT").waitFor();
    await shot("signing-in-window");
    await button("Use Secret for dark").waitFor();
    await shot("mine-signed-in");
    await button("Secret").click();
    await page.keyboard.press("Escape");
    assert.ok(!(await page.evaluate(() => localStorage.themespace)).includes("token"));
    assert.match(await page.evaluate(() => localStorage["themespace:login"]), /"token":"secret"/);
    await button("Account").click();
    await page.getByText("Signed in as Ada Lovelace").waitFor();
    await shot("account-signed-in");
    await page.keyboard.press("Escape");
    await page.evaluate(() => {
      const login = JSON.parse(localStorage["themespace:login"]);
      localStorage["themespace:login"] = JSON.stringify({ ...login, name: "Wolfeschlegelsteinhausenbergerdorff".repeat(2) });
    });
    await page.reload();
    await go("Appearance");
    await button("Account").click();
    await wait(100);
    await inWindow(page.getByRole("menu"), "the account's menu");
    await page.keyboard.press("Escape");
    await button("Add theme").click();
    await shot("long-name");
    await button("Sign out").click();
    assert.equal(await page.evaluate(() => localStorage["themespace:login"]), undefined);
    assert.equal(await button("Sign out").count(), 0);

    // ---- Everything in the panel's place.
    await page.goto(`${address}/?popup=no`);
    await go("Appearance");
    await button("Add theme").click();
    await page.getByRole("heading", { name: "Add a theme" }).waitFor();
    assert.equal(await page.getByRole("dialog").count(), 0);
    assert.equal(await focused(), "Add a theme");
    await shot("inline-all");
    await button("Close").click();
    assert.equal(await focused(), "Add theme");
    await button("Create theme").click();
    await page.getByLabel("Accent code").fill("#0000ff");
    await shot("inline-editor", true);
    await go("Notes");
    assert.notEqual(await variable("--ts-accent"), "#0000ff", "leaving the page puts the theme back");
    assert.deepEqual(errors, []);
    console.log(`${scheme} ${width}: passed`);
    await context.close();
  }
} finally {
  await browser.close();
  demo.kill();
  site.close();
}
