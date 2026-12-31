/** Uses the built app as someone would, then signs in, which opens a page in their browser. */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const { listen, use } = await import(pathToFileURL(process.env.CHECK).href);
const { _electron } = createRequire(join(dirname(process.env.CHECK), "web/package.json"))("playwright-core");
const { useHub } = await import("./hub.mjs");
const here = fileURLToPath(new URL(".", import.meta.url));
const picture = (name) => execFileSync("import", ["-window", "root", join(here, "..", `electron-${name}.png`)]);
const wrong = [];

const app = await _electron.launch({
  executablePath: createRequire(import.meta.url)("electron"),
  args: [here, "--ozone-platform=x11"],
  env: process.env,
  colorScheme: "light",
  chromiumSandbox: true,
});
try {
  // Nothing here reaches ThemeSpace itself.
  const asked = [];
  const site = "https://themespace.app";
  await app.context().route(`${site}/**`, (route) => {
    const { pathname } = new URL(route.request().url());
    asked.push(pathname);
    const json = pathname.endsWith("/device/code")
      ? { device_code: "a", user_code: "ABCD2345", verification_uri_complete: `${site}/device?user_code=ABCD2345`, interval: 1, expires_in: 60 }
      : pathname.endsWith("/device/token")
        ? { access_token: "a" }
        : { user: { displayName: "Ada" } };
    return route.fulfill({ json, headers: { "Access-Control-Allow-Origin": "*" } });
  });
  const page = await app.firstWindow();
  page.setDefaultTimeout(15_000);
  const said = listen(page);
  wrong.push(...(await use(page, { visit: () => page.reload() })));
  picture("app");
  // On Wayland its colors are then the theme's own. This display is X11, so only that it's asked.
  const off = await app.evaluate(({ app }) => app.commandLine.getSwitchValue("disable-features"));
  if (!off.split(",").includes("WaylandWpColorManagerV1")) wrong.push(`Colors aren't shown as written: ${off}`);
  wrong.push(...(await useHub(page, { visit: () => page.reload() })));
  picture("hub");
  if (asked.length) wrong.push(`asked for ${asked} before anyone signed in`);

  if (await page.evaluate(() => "require" in window || "process" in window)) wrong.push("the page can reach Node");
  // `shell.openExternal` starts `xdg-open`, which only writes the address down here.
  await page.getByRole("button", { name: "Account" }).click();
  await page.getByRole("menuitem", { name: "Sign in to ThemeSpace" }).click();
  await page.getByRole("button", { name: "Account" }).filter({ hasText: "A" }).waitFor();
  picture("signed-in");
  const opened = readFileSync(join(process.env.HOME, "opened"), "utf8").trim();
  if (opened !== `${site}/device?user_code=ABCD2345`) wrong.push(`opened ${opened}`);
  if (app.windows().length !== 1) wrong.push("one window");
  wrong.push(...said);
} catch (error) {
  wrong.push(String(error));
} finally {
  await app.close();
}
for (const what of wrong) console.error(what);
process.exit(wrong.length ? 1 : 0);
