/**
 * Uses the panel's hub row, with another app on the same computer. Both are in the folder that
 * `hidden.mjs` made for them. The Tauri app uses this one too.
 */
import { chmodSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

const native = join(dirname(process.env.CHECK), `electron/native/linux-${process.arch}.node`);
const wait = (ms) => new Promise((ready) => setTimeout(ready, ms));

/** Returns what went wrong. */
export async function useHub(page, { visit }) {
  if (!process.env.XDG_DATA_HOME?.startsWith(homedir())) throw new Error("This isn't a hidden home.");
  const wrong = [];
  const until = async (test, what) => {
    for (let i = 0; i < 50; i++) {
      if (await test()) return;
      await wait(100);
    }
    wrong.push(`the hub: ${what}`);
  };
  const row = page.locator(".tsp-hub"),
    button = row.locator(".tsp-button"),
    toggle = row.locator("input");
  const says = async (text) => (await row.textContent()).includes(text);
  const isOn = () => page.evaluate(() => document.querySelector(".tsp-hub input").checked);
  const saved = async () => JSON.parse(await page.evaluate(() => localStorage.themespace));

  await row.waitFor();
  await until(isOn, "it's on from the start");
  await until(() => says("Get hub"), "it isn't here yet");

  // The program opens the page, which `hidden.mjs` writes down.
  const pages = join(homedir(), "opened");
  await button.click();
  await until(() => existsSync(pages) && readFileSync(pages, "utf8").trim() === "https://themespace.app/hub", "Get hub opens its page");
  rmSync(pages, { force: true });

  // Another app adds a theme, and has the ones from here.
  const paint = createRequire(import.meta.url)(native).link("Paint", process.execPath);
  let theirs = { ...(await saved()), seen: undefined, added: [] };
  const paints = async () => {
    const told = JSON.parse(await paint.answer(JSON.stringify({ do: "hear", settings: theirs })));
    theirs = told.settings ?? theirs;
    return told;
  };
  theirs.added = [{ theme: { ...theirs.light, id: "rose", name: "Rose of Paint" } }];
  if ((await paints()).problem) wrong.push("the hub: the other app couldn't share");
  await until(async () => (await saved()).added.some(({ theme }) => theme.name === "Rose of Paint"), "a theme arrives from another app");
  await until(async () => (await page.getByText("Rose of Paint").count()) > 0, "its card shows");
  await until(() => says("also in Paint"), "it says which app it shares with");
  const names = JSON.parse(readFileSync(join(process.env.XDG_DATA_HOME, "themespace/hub.json"), "utf8"));
  if (!JSON.stringify(names).includes('"Notebook"') && !JSON.stringify(names).includes('"notebook"')) wrong.push("the hub: the app's name");

  // The hub comes to this computer, and the button opens it.
  const hub = join(homedir(), "a-hub"),
    opened = join(homedir(), "hub-opened");
  writeFileSync(hub, `#!/bin/sh\necho "$@" > '${opened}'\n`);
  chmodSync(hub, 0o700);
  writeFileSync(join(process.env.XDG_DATA_HOME, "themespace/hub-program"), hub);
  await until(() => says("Open hub"), "it notices the hub");
  await button.click();
  await until(() => existsSync(opened) && readFileSync(opened, "utf8") === "hub\n", "Open hub opens it");

  // Off stays off.
  await toggle.click();
  await until(async () => !(await isOn()), "it turns off");
  await visit();
  await row.waitFor();
  await wait(1200);
  if (await isOn()) wrong.push("the hub: it's still off the next time");
  if (!(await says("Off."))) wrong.push("the hub: it says it's off");
  if (!(await page.getByText("Rose of Paint").count())) wrong.push("the hub: an app that's off keeps its themes");
  await toggle.click();
  await until(isOn, "it turns on again");
  await wait(300);
  return wrong;
}
