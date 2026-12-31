/**
 * Uses the built app as someone would, then signs in, which opens a page in their browser.
 * It's drawn by WebKitGTK, which Playwright can't join, so `page` here is as much of
 * Playwright's as `use` needs, over the WebDriver that Tauri has.
 *   node check.mjs <the built app>
 */
import { execFileSync, spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const { freePort, use } = await import(pathToFileURL(process.env.CHECK).href);
const { useHub } = await import(new URL("apps/electron/hub.mjs", pathToFileURL(process.env.CHECK)).href);
const here = fileURLToPath(new URL(".", import.meta.url));
const wait = (ms) => new Promise((ready) => setTimeout(ready, ms));
const picture = (name) => execFileSync("import", ["-window", "root", join(here, "..", `tauri-2-${name}.png`)]);
const wrong = [];

const port = await freePort();
spawn("tauri-driver", ["--port", String(port), "--native-port", String(await freePort())], { stdio: "inherit" });
let session = "";
async function ask(path, body, method = "POST") {
  const response = await fetch(`http://127.0.0.1:${port}/session${session}${path}`, {
    method,
    ...(body && { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }),
  });
  const { value } = await response.json();
  if (value?.error) throw new Error(`${path}: ${value.error}: ${value.message}`);
  return value;
}
/** Runs a function in the page. */
const evaluate = (run, ...args) => ask("/execute/sync", { script: `return (${run}).apply(null, arguments)`, args });

/** Finds elements the way Playwright's locators do. Each step looks inside what the last one found. */
function find(steps) {
  const shown = (el) => el.checkVisibility({ visibilityProperty: true }) && el.getClientRects().length > 0;
  const text = (el) => el.textContent.replace(/\s+/g, " ").trim();
  const named = (el) =>
    el.getAttribute("aria-label") ??
    (el.getAttribute("aria-labelledby") ? el.getAttribute("aria-labelledby").split(" ").map((id) => text(document.getElementById(id))).join(" ") : text(el));
  const matches = (value, { pattern, flags, exact, plain }) =>
    pattern !== undefined ? new RegExp(pattern, flags).test(value) : exact ? value === plain : value.toLowerCase().includes(plain.toLowerCase());
  const tags = { button: "button", link: "a[href]", dialog: "dialog" };
  let found = [document];
  for (const { css, role, name, label, says, at, or } of steps) {
    if (at !== undefined) found = found.slice(at, at + 1);
    else if (or) found = [...found, ...find(or)];
    else {
      const selector = css ?? (role ? `${tags[role] ? `${tags[role]}:not([role]),` : ""}[role=${role}]` : label ? "[aria-label]" : "*");
      found = [...new Set(found.flatMap((el) => [...el.querySelectorAll(selector)]))].filter(
        (el) =>
          (!role || (shown(el) && (!name || matches(named(el), name)))) &&
          (!label || matches(named(el), label)) &&
          // The innermost element that says it, or for a selector, any that does.
          (!says || (matches(text(el), says) && (css || ![...el.children].some((child) => matches(text(child), says))))),
      );
    }
  }
  return found;
}
const said = (value, exact) => (value instanceof RegExp ? { pattern: value.source, flags: value.flags } : { plain: value, exact });
const key = "element-6066-11e4-a52e-4f735466cecf";
class Locator {
  constructor(steps) {
    this.steps = steps;
  }
  then = undefined;
  with = (step) => new Locator([...this.steps, step]);
  locator = (css, { hasText } = {}) => this.with({ css, ...(hasText && { says: said(hasText) }) });
  getByRole = (role, { name, exact } = {}) => this.with({ role, ...(name && { name: said(name, exact) }) });
  getByLabel = (label) => this.with({ label: said(label) });
  getByText = (text) => this.with({ says: said(text) });
  nth = (at) => this.with({ at });
  first = () => this.nth(0);
  or = ({ steps }) => this.with({ or: steps });
  /** Does something with what's found, in the page. */
  read = (run) => ask("/execute/sync", { script: `${find}; return (${run})(find(arguments[0]))`, args: [this.steps] });
  count = () => this.read((all) => all.length);
  allTextContents = () => this.read((all) => all.map((el) => el.textContent));
  isVisible = () => this.read((all) => !!all[0]?.checkVisibility({ visibilityProperty: true }));
  async textContent() {
    await this.waitFor();
    return this.read((all) => all[0].textContent);
  }
  async waitFor() {
    for (let i = 0; i < 150; i++) {
      if (await this.isVisible()) return;
      await wait(100);
    }
    throw new Error(`It never showed: ${JSON.stringify(this.steps)}`);
  }
  /** The browser's own click, with a pointer that has to reach it. */
  async click() {
    await this.waitFor();
    const all = await this.read((all) => all);
    if (all.length !== 1) throw new Error(`${all.length} match: ${JSON.stringify(this.steps)}`);
    await ask(`/element/${all[0][key]}/click`, {});
  }
  async fill(text) {
    await this.waitFor();
    const [field] = await this.read((all) => all);
    await ask(`/element/${field[key]}/clear`, {});
    await ask(`/element/${field[key]}/value`, { text });
  }
}
const page = Object.assign(new Locator([]), { evaluate });

/** Collects what goes wrong in the page. WebKit's driver has no log to read. */
async function open() {
  await ask("/refresh", {});
  await evaluate(() => {
    window.said = [];
    for (const level of ["error", "warn"]) console[level] = (...all) => window.said.push(all.join(" "));
    for (const event of ["error", "unhandledrejection", "securitypolicyviolation"])
      window.addEventListener(event, (e) => window.said.push(`${event}: ${e.message ?? (e.reason && (e.reason.message ?? JSON.stringify(e.reason))) ?? `${e.violatedDirective} ${e.blockedURI}`}`));
  });
}

try {
  for (let i = 0; !session; i++)
    try {
      const { sessionId } = await ask("", { capabilities: { alwaysMatch: { "tauri:options": { application: resolve(process.argv[2]) } } } });
      session = `/${sessionId}`;
    } catch (error) {
      if (i === 50 || !/fetch failed/.test(error)) throw error;
      await wait(100);
    }
  const address = await evaluate(() => location.href);
  if (address !== "tauri://localhost" && address !== "tauri://localhost/") wrong.push(`the app is at ${address}`);
  const heard = [];
  const hear = async () => heard.push(...((await evaluate(() => window.said)) ?? []));
  wrong.push(...(await use(page, { visit: open, reload: async () => (await hear(), await open()) })));
  picture("app");
  const [wide, high] = await evaluate(() => {
    const { width, height } = document.querySelector(".tsp-circle").getBoundingClientRect();
    return [width, height];
  });
  if (wide !== high) wrong.push(`a theme's circle is ${wide} by ${high}`);

  wrong.push(...(await useHub(page, { visit: open })));
  picture("hub");

  // ThemeSpace's own answers, so nothing here reaches it.
  await evaluate(() => {
    const site = "https://themespace.app",
      { fetch } = window;
    window.fetch = async (address, options) => {
      // Tauri's own messages go this way too.
      if (!String(address).startsWith(site)) return fetch(address, options);
      return Response.json(
        address.endsWith("/device/code")
          ? { device_code: "a", user_code: "ABCD2345", verification_uri_complete: `${site}/device?user_code=ABCD2345`, interval: 1, expires_in: 60 }
          : address.endsWith("/device/token")
            ? { access_token: "a" }
            : { user: { displayName: "Ada" } },
      );
    };
  });
  await page.getByRole("button", { name: "Account" }).click();
  await page.getByRole("menuitem", { name: "Sign in to ThemeSpace" }).click();
  await page.locator('button[aria-label="Account"]', { hasText: "A" }).waitFor();
  picture("signed-in");
  // The opener starts `xdg-open`, which only writes the address down here.
  const written = join(process.env.HOME, "opened");
  for (let i = 0; i < 30 && !existsSync(written); i++) await wait(100);
  const opened = existsSync(written) ? readFileSync(written, "utf8").trim() : "nothing";
  if (opened !== "https://themespace.app/device?user_code=ABCD2345") wrong.push(`opened ${opened}`);
  await hear();
  wrong.push(...heard);
} catch (error) {
  picture("failed");
  wrong.push(String(error.stack));
} finally {
  await ask("", undefined, "DELETE").catch(() => {});
}
for (const what of wrong) console.error(what);
process.exit(wrong.length ? 1 : 0);
