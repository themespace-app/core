import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { rebase, type Pair } from "../src/core/hub";
import { add, choose, defaultSettings, readSettings, remove, setFavorite, type Settings } from "../src/core/settings";
import { createThemeStore } from "../src/core/store";
import { mine, nord } from "./shared";

const saved = new Map<string, string>();
const page = {
  localStorage: {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, text: string) => void saved.set(key, text),
  },
  matchMedia: () => ({ matches: true, addEventListener() {}, removeEventListener() {} }),
  document: {
    documentElement: { style: { setProperty() {}, removeProperty() {} }, classList: { toggle() {}, contains: () => true }, dataset: {} },
  },
  MutationObserver: class {
    observe() {}
    disconnect() {}
  },
  addEventListener() {},
  removeEventListener() {},
};
Object.assign(globalThis, page, { window: page });

type Ask = { do: string; settings: Settings; on?: boolean };
/** Stands in for `Link::answer`, which has tests of its own in the Rust crate. */
let hub: { mark: number; asked: Ask[]; settings: unknown; waiting: Pair | null; problem: string | null; before?: () => void };
const plain = <Value>(value: Value): Value => JSON.parse(JSON.stringify(value));
beforeEach(() => {
  saved.clear();
  hub = { mark: 0, asked: [], settings: null, waiting: null, problem: null };
  Object.assign(globalThis, {
    __TAURI_INTERNALS__: undefined,
    async themespaceHub(request: string) {
      const ask = JSON.parse(request) as Ask;
      if (ask.do === "look") return JSON.stringify({ mark: String(hub.mark) });
      hub.asked.push(ask);
      const { settings, waiting, problem } = hub;
      hub.before?.();
      const on = ask.on ?? true;
      return JSON.stringify({ mark: String(hub.mark), settings, waiting, problem, on, text: "", clashes: [], hasHub: true });
    },
  });
});
const until = async (test: () => boolean) => {
  for (let i = 0; i < 200 && !test(); i++) await new Promise((ready) => setTimeout(ready, 10));
  assert.ok(test());
};
async function started(options: Parameters<typeof createThemeStore>[0] = {}) {
  const store = createThemeStore(options);
  const stop = store.start();
  await until(() => !!store.hub.status());
  return { store, stop };
}

test("what the hub saw is kept with the settings", () => {
  const seen = { folder: "a", themes: {} };
  assert.deepEqual(readSettings({ ...defaultSettings, seen }).seen, seen);
  assert.equal(readSettings({ ...defaultSettings, apart: true }).apart, true);
  assert.ok(!("seen" in readSettings(defaultSettings) || "apart" in readSettings(defaultSettings)));
  assert.deepEqual(setFavorite(readSettings({ seen }), "nord", true).seen, seen);
});

test("a change goes to the hub, and another app's comes back and is saved", async () => {
  const changes: Settings[] = [];
  const { store, stop } = await started({ onChange: (settings) => changes.push(settings) });
  assert.equal(hub.asked.length, 1);
  store.set(choose(store.get(), nord));
  await until(() => hub.asked.length === 2);
  assert.equal(hub.asked[1].settings.dark.id, "nord");

  hub.settings = plain({ ...add(store.get(), { theme: mine("rose") }).settings, seen: { group: "g" } });
  hub.mark++;
  await until(() => store.get().added.length === 1);
  hub.settings = null;
  assert.deepEqual(JSON.parse(saved.get("themespace")!).seen, { group: "g" });
  assert.deepEqual(changes.map((s) => s.dark.id), ["nord", "rose"]);
  stop();
});

test("what someone does while the hub answers isn't lost", async () => {
  const { store, stop } = await started();
  hub.settings = plain(add(store.get(), { theme: mine("rose") }).settings);
  hub.before = () => {
    hub.before = undefined;
    hub.settings = null;
    store.set({ ...store.get(), mode: "light" });
  };
  hub.mark++;
  await until(() => store.get().added.length === 1);
  assert.equal(store.get().mode, "light");
  await until(() => hub.asked.at(-1)!.settings.mode === "light");
  stop();
});

test("changes on both sides are put together, theme by theme", () => {
  const all = (...ids: string[]) => ids.reduce((s, id) => add(s, { theme: mine(id, { name: id }) }).settings, defaultSettings);
  const ids = ({ added }: Settings) => added.map((a) => a.theme.id);
  const sent = all("a", "b");
  // The hub brought "c" and took "a" away. Here "b" went and "d" came.
  assert.deepEqual(ids(rebase(remove(all("a", "b", "c"), "a"), sent, remove(all("a", "b", "d"), "b"))), ["c", "d"]);
  // A theme that changed here stays as it is here.
  const edited = add(sent, { theme: mine("a", { name: "a", description: "here" }) }).settings;
  const theirs = add(sent, { theme: mine("a", { name: "a", description: "there" }) }).settings;
  assert.equal(rebase(theirs, sent, edited).added[0].theme.description, "here");
});

test("a theme that waits in the hub is worn and not saved, under one someone is making", async () => {
  const { store, stop } = await started();
  const dark = store.get().dark.id;
  hub.waiting = { light: nord, dark: nord };
  hub.mark++;
  await until(() => store.worn().dark.id === "nord");
  assert.equal(store.get().dark.id, dark);
  assert.ok(!saved.has("themespace"));
  store.wearInstead((settings) => ({ ...settings, dark: mine("draft") }));
  assert.deepEqual([store.worn().light.id, store.worn().dark.id], ["nord", "draft"]);
  store.wearInstead(undefined);
  hub.waiting = null;
  hub.mark++;
  await until(() => store.worn().dark.id === dark);
  stop();
});

test("turning it off says so, and a problem is told each time", async () => {
  const { store, stop } = await started();
  hub.problem = "Couldn't.";
  await store.hub.turn(false);
  const first = store.hub.status()!;
  assert.deepEqual([first.on, first.problem], [false, { text: "Couldn't." }]);
  await store.hub.turn(false);
  assert.notEqual(store.hub.status()!.problem, first.problem);
  stop();
});

test("it's found in Tauri, and left out where there's none or an app says so", async () => {
  const { themespaceHub } = globalThis as unknown as { themespaceHub: (request: string) => Promise<string> };
  createThemeStore({ hub: false }).start();
  assert.equal(hub.asked.length, 0);
  let tries = 0;
  Object.assign(globalThis, { themespaceHub: async () => (tries++, Promise.reject(new Error("No handler"))) });
  const without = createThemeStore();
  without.start();
  await new Promise((ready) => setTimeout(ready, 700));
  assert.deepEqual([tries, without.hub.status()], [1, undefined]);
  Object.assign(globalThis, {
    themespaceHub: undefined,
    __TAURI_INTERNALS__: {
      invoke: (command: string, { request }: { request: string }) =>
        command === "plugin:themespace|ask" ? themespaceHub(request) : Promise.reject(command),
    },
  });
  (await started()).stop();
  assert.equal(hub.asked.length, 1);
});
