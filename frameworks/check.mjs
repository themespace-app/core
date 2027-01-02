/**
 * Uses the built panels in real apps, as someone would:
 *   node frameworks/check.mjs                 every app, in development and production
 *   node frameworks/check.mjs nuxt --mode dev one app, one way
 *   node frameworks/check.mjs --no-pack …     with the packages packed last time
 *
 * Each folder in `apps` is an app with an `app.json`:
 *   uses     the packages it needs, by folder: "js", "web", "vue"…
 *   build    makes it for production, when it has to be made
 *   dev, start   serve it at $PORT
 *   server   whether a server draws its pages, so `themeScript` can be checked alone.
 *            "start" when only the made site does
 *   allow    texts of warnings that aren't the panel's, each with why
 * Its first page has the panel, and shows the appearance in `[data-appearance]`. A link or
 * button named "Notes" leaves for a page without the panel, and "Settings" comes back.
 */
import { execFileSync, spawn } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, readlinkSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { homedir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const { chromium } = createRequire(join(here, "web/package.json"))("playwright-core");
const work = process.env.THEMESPACE_APPS ?? join(homedir(), ".cache/themespace-apps");
const folderOf = (name) => join(here, name === "js" ? "../js" : name);
const wait = (ms) => new Promise((ready) => setTimeout(ready, ms));

export const readApp = (name) => JSON.parse(readFileSync(join(here, "apps", name, "app.json"), "utf8"));

/** Packs a built package the way npm would publish it. */
export function pack(name) {
  const packs = join(work, "packs");
  mkdirSync(packs, { recursive: true });
  // A list, or from npm 12 on an object by name.
  const [{ filename }] = Object.values(
    JSON.parse(execFileSync("npm", ["pack", "--json", "--ignore-scripts", "--pack-destination", packs, existsSync(join(folderOf(name), "dist/package.json")) ? "./dist" : "."], { cwd: folderOf(name), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })),
  );
  renameSync(join(packs, filename), join(packs, `${name}.tgz`));
}

export async function freePort() {
  const server = createServer().listen(0, "127.0.0.1");
  await new Promise((ready) => server.once("listening", ready));
  const { port } = server.address();
  await new Promise((closed) => server.close(closed));
  return port;
}

/** Stops everything started from a folder, including servers that left their parent. */
export function stopAll(folder) {
  for (const pid of readdirSync("/proc").filter((name) => /^\d+$/.test(name) && +name !== process.pid)) {
    try {
      const at = readlinkSync(`/proc/${pid}/cwd`);
      if (at === folder || at.startsWith(folder + "/")) process.kill(+pid, "SIGKILL");
    } catch {
      // It ended, or it's someone else's.
    }
  }
}

function run(command, cwd, env = {}) {
  return new Promise((done, failed) => {
    let said = "";
    const child = spawn(command, { cwd, shell: true, env: { ...process.env, ...env } });
    for (const out of [child.stdout, child.stderr]) out.on("data", (text) => (said += text));
    child.on("close", (code) => (code ? failed(new Error(`${command} failed:\n${said.slice(-2500)}`)) : done(said)));
  });
}

/** Copies an app next to the packages and installs it. */
export async function install(name) {
  const folder = join(work, name);
  mkdirSync(folder, { recursive: true });
  stopAll(folder);
  // The packages change without their version changing.
  for (const old of readdirSync(folder)) if (old !== "node_modules") rmSync(join(folder, old), { recursive: true });
  rmSync(join(folder, "node_modules/@themespace"), { recursive: true, force: true });
  // Bundlers keep what they made from a package until its version changes.
  if (existsSync(join(folder, "node_modules")))
    for (const kept of readdirSync(join(folder, "node_modules")))
      if (kept.startsWith(".") && kept !== ".bin") rmSync(join(folder, "node_modules", kept), { recursive: true });
  cpSync(join(here, "apps", name), folder, { recursive: true });
  if (existsSync(join(folder, "package.json")))
    await run("npm install --no-audit --no-fund", folder);
  return folder;
}

/** What every app must do. `visit` opens its first page again. Returns what went wrong. */
export async function use(page, { visit, reload = visit, settle = 500 }) {
  const wrong = [];
  const check = (ok, what) => ok || wrong.push(what);
  const variable = (name = "--background") =>
    page.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim(), name);
  const until = async (test, what) => {
    for (let i = 0; i < 40; i++) {
      if (await test()) return;
      await wait(100);
    }
    wrong.push(what);
  };
  const go = (name) => page.getByRole("link", { name, exact: true }).or(page.getByRole("button", { name, exact: true })).first().click();
  const panel = page.locator(".tsp-panel");
  const says = () => page.locator("[data-appearance]").first().textContent();

  await visit();
  await panel.waitFor();
  await wait(settle);
  check((await panel.count()) === 1, "one panel");
  await until(async () => (await says())?.trim() === "light", "the app can read the appearance");
  const first = await variable();
  const cards = page.getByRole("button", { name: /^Use .+ for light$/ });
  await cards.nth(1).click();
  await until(async () => (await variable()) !== first, "picking a theme changes the page");
  await page.locator(".tsp-tile", { hasText: "Dark" }).click();
  await until(() => page.evaluate(() => document.documentElement.classList.contains("dark")), "Dark makes it dark");
  await until(async () => (await says())?.trim() === "dark", "the app hears about the change");
  const dark = await variable();

  await page.getByRole("button", { name: "Add theme", exact: true }).click();
  const tabs = page.getByRole("group", { name: "Which themes to show" }).getByRole("button");
  check((await tabs.allTextContents()).join() === "All,Favorites,Mine,In use,Official,Collections", "every tab but Community, which is online, in order");
  await page.getByLabel("Search themes").fill("gruvbox");
  await until(async () => (await page.getByRole("dialog").getByText(/gruvbox/i).count()) > 3, "search finds themes that load later");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).first().click();
  await until(async () => (await page.getByRole("dialog", { name: "Add a theme" }).count()) === 0, "the dialog closes");

  // The editor belongs to the app, not to the page it was opened on.
  await page.getByRole("button", { name: "Create theme", exact: true }).click();
  const editor = page.locator("form.tsp-root, .tsp-root form").first();
  await editor.waitFor();
  await go("Notes");
  await until(async () => (await panel.count()) === 0, "the panel leaves with its page");
  check(await editor.isVisible(), "the editor stays open on another page");
  await editor.getByRole("button", { name: "Close", exact: true }).first().click();
  await until(async () => (await editor.count()) === 0, "the editor closes");
  check((await variable()) === dark, "closing the editor puts the theme back");
  // Some routers write the attributes of <html> again for each page.
  const isDark = () => page.evaluate(() => document.documentElement.classList.contains("dark"));
  check(await isDark(), "another page is still dark");
  await go("Settings");
  await panel.waitFor();
  check((await panel.count()) === 1, "one panel after coming back");

  await reload();
  await panel.waitFor();
  await wait(settle);
  check((await variable()) === dark, "the theme is remembered");
  check(await isDark(), "it's still dark");
  await until(async () => (await says())?.trim() === "dark", "the app reads a remembered appearance");
  return wrong;
}

const ignored = [/favicon\.ico/, /Download the (React|Vue|Apollo) DevTools/i];
/** Collects what the browser complains about. */
export function listen(page, allow = []) {
  const said = new Set();
  const add = (text) => {
    if (![...ignored, ...allow.map((one) => new RegExp(one.text))].some((one) => one.test(text)))
      said.add(text.replace(/\s+/g, " ").slice(0, 600));
  };
  page.on("pageerror", (error) => add(String(error)));
  page.on("console", (m) => ["error", "warning"].includes(m.type()) && add(`${m.text()} ${m.location().url}`));
  return said;
}

async function serve(name, mode, browser, folder) {
  const app = readApp(name),
    port = String(await freePort()),
    url = `http://localhost:${port}/`;
  let log = "";
  const child = spawn(app[mode], { cwd: folder, shell: true, detached: true, env: { ...process.env, PORT: port, CI: "1", BROWSER: "none", NODE_ENV: mode === "dev" ? "development" : "production" } });
  for (const out of [child.stdout, child.stderr]) out.on("data", (text) => (log += text));
  const context = await browser.newContext({ viewport: { width: 1100, height: 900 }, colorScheme: "light" });
  try {
    let html;
    for (let i = 0; i < 180 && html === undefined; i++) {
      html = await fetch(url).then((r) => (r.ok ? r.text() : undefined), () => undefined);
      if (html === undefined) await wait(500);
    }
    if (html === undefined) throw new Error(`It never answered:\n${log.slice(-2000)}`);
    if (mode === "dev") {
      // The first visit makes a development server prepare its packages, and maybe reload.
      const warm = await context.newPage();
      await warm.goto(url);
      await warm.locator(".tsp-panel").waitFor({ timeout: 60_000 });
      await wait(3000);
      await warm.close();
    }
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    const said = listen(page, app.allow);
    const wrong = await use(page, { visit: () => page.goto(url), settle: mode === "dev" ? 1500 : 500 });
    await page.screenshot({ path: join(work, `${name}-${mode}.png`) });
    wrong.push(...said);
    if (app.server === true || app.server === mode) {
      const dark = await page.evaluate(() => document.documentElement.style.getPropertyValue("--background"));
      // Without the page's own files, only `themeScript` can put the theme on.
      const early = await context.newPage();
      await early.route("**/*", (route) => (route.request().isNavigationRequest() ? route.continue() : route.abort()));
      await early.goto(url, { waitUntil: "commit" });
      await early.waitForTimeout(500);
      if ((await early.evaluate(() => document.documentElement.style.getPropertyValue("--background"))) !== dark)
        wrong.push("the saved theme is there before the app starts");
    }
    return wrong;
  } catch (error) {
    return [String(error).slice(0, 2500)];
  } finally {
    await context.close();
    try {
      process.kill(-child.pid, "SIGKILL");
    } catch {
      // It stopped by itself.
    }
    stopAll(folder);
  }
}

async function main() {
  const args = process.argv.slice(2),
    at = args.indexOf("--mode"),
    only = at < 0 ? undefined : args.splice(at, 2)[1],
    packs = !args.includes("--no-pack"),
    named = args.filter((arg) => !arg.startsWith("--"));
  const names = named.length ? named : readdirSync(join(here, "apps")).filter((name) => existsSync(join(here, "apps", name, "app.json")));
  if (packs) for (const name of new Set(names.flatMap((one) => readApp(one).uses))) pack(name);
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/usr/bin/chromium-browser" });
  let failed = 0;
  const report = (name, mode, wrong, from) => {
    failed += wrong.length ? 1 : 0;
    console.log(`${wrong.length ? "✖" : "✔"} ${name} ${mode} (${Math.round((Date.now() - from) / 1000)}s)`);
    for (const what of wrong) console.log(`    ${what.replaceAll("\n", "\n    ")}`);
  };
  const queue = [...names];
  const worker = async () => {
    for (let name; (name = queue.shift()); ) {
      const from = Date.now(),
        app = readApp(name);
      try {
        const folder = await install(name);
        // Apps that aren't served, such as Electron's, bring their own way to be used.
        if (app.check) {
          await run(app.check, folder, { CHECK: join(here, "check.mjs") });
          report(name, "app", [], from);
          continue;
        }
        if (app.dev && only !== "start") report(name, "dev", await serve(name, "dev", browser, folder), from);
        if (only === "dev") continue;
        if (app.build) await run(app.build, folder, { NODE_ENV: "production" });
        report(name, "production", await serve(name, "start", browser, folder), from);
      } catch (error) {
        report(name, "app", [String(error.message ?? error)], from);
      }
    }
  };
  await Promise.all(Array.from({ length: Number(process.env.APPS_AT_ONCE ?? 2) }, worker));
  await browser.close();
  console.log(failed ? `${failed} failed` : "All passed");
  process.exit(failed ? 1 : 0);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
