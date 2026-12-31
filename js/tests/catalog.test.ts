import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { presets } from "../../lib/theme";
import { createCatalog, everything, pick, themespace, tinted } from "../src/core/catalog";
import { snapshot } from "../src/core/css";
import { bring, entered, files, typed, writeCodes } from "../src/core/bring";
import { readPasted, uploadLink } from "../src/core/link";
import {
  add,
  choose,
  codeFor,
  defaultSettings,
  exportThemes,
  insert,
  insertAll,
  mainList,
  readSettings,
  remove,
  startWith,
} from "../src/core/settings";
import { darkOnly, mine, nord } from "./shared";

const ids = (themes: readonly { id: string }[]) => themes.map((t) => t.id);

test("an app chooses the themes it offers", async () => {
  const nordCode = everything.codeOf("nord")!;
  const own = mine("own");
  const catalog = createCatalog([own, pick("dracula", nordCode)], { main: 2 });
  assert.deepEqual(ids(catalog.themes), ["own", "dracula", "nord"]);
  assert.deepEqual(ids(catalog.featured), ["own", "dracula"]);
  assert.equal(catalog.hasMore, true);
  assert.deepEqual(ids(await catalog.load()), ["own", "dracula", "nord"], "nothing else comes");
  assert.equal(await catalog.byCode(nordCode), nord);
  assert.equal(await catalog.byCode(everything.codeOf("comfy")!), undefined);
  assert.equal(startWith(catalog).light.id, "own");
  assert.equal(createCatalog([own]).hasMore, false);
  assert.throws(() => pick("zenburn"), /themespace catalog/);
  assert.throws(() => createCatalog([tinted]), /besides `tinted`/);
});

test("the ones from Tinted Theming come last and only when asked for", async () => {
  const catalog = createCatalog([tinted, themespace]);
  assert.equal(catalog.themes.length, presets.length);
  assert.deepEqual([catalog.rest().length, catalog.has("zenburn")], [0, true]);
  assert.equal(catalog.find("zenburn"), undefined);
  assert.equal((await catalog.byCode(catalog.codeOf("zenburn")!))!.id, "zenburn");
  assert.equal(catalog.rest().length, (await catalog.load()).length - presets.length);
});

test("a catalogue keeps both of two themes with one ID", async () => {
  const other = mine("nord", { author: "Ada" });
  const file = { themes: [{ theme: other, code: "KQMX-HTZR" }, { theme: other }] };
  const catalog = createCatalog([pick("nord"), file]);
  assert.deepEqual(ids(catalog.themes), ["nord", "nord-2"]);
  assert.equal((await catalog.byCode("KQMXHTZR"))!.id, "nord-2");
  assert.throws(() => createCatalog([[nord, {}]]), /^Error: Theme 2: /);
});

test("an app with only dark themes is always dark", () => {
  const catalog = createCatalog([darkOnly("night")]);
  const settings = { ...startWith(catalog), mode: "system" as const };
  assert.deepEqual([settings.light.id, settings.dark.id], ["night", "night"]);
  assert.equal(snapshot(settings).mode, "dark");
  assert.equal(readSettings({}, catalog).dark.id, "night");
});

test("adding and removing go by the app's catalogue", () => {
  const catalog = createCatalog([pick("dracula")]);
  const start = startWith(catalog);
  // Nord isn't in this app, so it's kept.
  const { settings } = add(start, { theme: nord }, catalog);
  assert.deepEqual(ids(mainList(settings, catalog)), ["dracula", "nord"]);
  assert.equal(remove(settings, "nord", catalog).dark.id, "dracula");
  const kept = insert(start, { theme: nord }, catalog).settings;
  assert.equal(kept.dark.id, "dracula", "kept, not used");
});

test("what's exported comes back, and can be an app's catalogue", async () => {
  let settings = add(defaultSettings, { theme: mine("one"), code: "KQMXHTZR", private: true }).settings;
  settings = add(settings, { theme: darkOnly("two") }).settings;
  const pasted = readPasted("\ufeff" + exportThemes(settings));
  assert.ok("themes" in pasted);
  const back = insertAll(defaultSettings, pasted.themes);
  assert.deepEqual(back.settings.added, settings.added);
  assert.equal(back.settings.dark.id, "comfy", "none is used");
  assert.deepEqual(insertAll(back.settings, pasted.themes).settings, back.settings, "twice is once");
  const catalog = createCatalog([JSON.parse(exportThemes(settings))]);
  assert.equal(codeFor(startWith(catalog), "one", catalog), "KQMXHTZR");
  assert.equal(choose(startWith(catalog), catalog.themes[1]).dark.id, "two");
});

test("codes, JSON and links are read", () => {
  const code = everything.codeOf("nord")!;
  for (const text of [code, ` ${code.toLowerCase()} `, `https://themespace.app/themes/${code}`, "https://themespace.app/themes/preset-nord?x=1"])
    assert.deepEqual(readPasted(text), { code }, text);
  for (const text of ["kqmx-htzr", "https://themespace.app/themes/KQMXHTZR/", "https://themespace.app/open/KQMXHTZR#x"])
    assert.deepEqual(readPasted(text), { code: "KQMXHTZR" }, text);
  const published = "0b9f2c4e-1111-4222-8333-444455556666";
  assert.deepEqual(readPasted(`https://themespace.app/themes/${published}`), { published });
  assert.deepEqual(readPasted(JSON.stringify(nord)), { theme: nord });
  for (const [text, why] of [
    ["hello", /isn't a theme code/],
    ["", /isn't a theme code/],
    ["{", /mistake in it/],
    ["https://themespace.app/#share=abc", /Copy all of it/],
  ] as const)
    assert.throws(() => readPasted(text), why, text);
});

test("links that carry a theme are the ones the Rust crate reads", async () => {
  const file = new URL("../../rust/themespace/tests/fixtures/links.json", import.meta.url);
  const known = await everything.load();
  for (const { id, link } of JSON.parse(readFileSync(file, "utf8"))) {
    const theme = known.find((t) => t.id === id)!;
    assert.deepEqual(readPasted(link), { theme }, id);
    assert.equal(uploadLink("https://themespace.app/", theme), link, id);
  }
});

/** What someone's text or files bring, by name, and what's said about the rest. */
const brought = async (items: ReturnType<typeof typed>) => {
  const { themes, problem } = await bring(items, everything, "http://127.0.0.1:1");
  return [themes.map((added) => added.theme.name), problem];
};

test("many themes can be brought in at once, as in the Rust crate", async () => {
  await everything.load();
  const [nord, dracula] = ["nord", "dracula"].map((id) => everything.codeOf(id)!);
  const link = (code: string) => `https://themespace.app/themes/${code}`;
  for (const between of [" ", ", ", "\n", " \n, "]) {
    assert.deepEqual(await brought(typed(nord + between + dracula, true)), [["Nord", "Dracula"], undefined]);
    assert.deepEqual(await brought(typed(link(nord) + between + link(dracula), true)), [["Nord", "Dracula"], undefined]);
  }
  assert.deepEqual(await brought(typed(`${nord.slice(0, 2)} ${nord.slice(2)}`, true)), [["Nord"], undefined]);
  assert.deepEqual(await brought(typed(`${nord} ${nord}`, true)), [["Nord"], undefined]);
  const not = "That isn't a theme code, link or JSON. Codes are 5 or 8 letters without vowels, like SHJLK or KQMX-HTZR.";
  assert.deepEqual(await brought(typed("hello there", true)), [[], not]);
  assert.deepEqual(await brought(typed(`${nord} hello ${link("oops")}`, true)), [
    ["Nord"],
    `${not} (hello, https://themespace.app/themes/oops)`,
  ]);
  assert.deepEqual(await brought(typed(nord, false)), [[], "That isn't a theme's JSON."]);
});

test("many files can be brought in at once, as in the Rust crate", async () => {
  const theme = (name: string) => JSON.stringify({ ...nord, id: name, name });
  const file = (name: string, text: string) => new File([text], name);
  const broken = "That JSON is incomplete or has a mistake in it.";
  assert.deepEqual(
    await brought(await files([
      file("a.json", "\ufeff" + theme("A")),
      file("list.json", `[${theme("B")},${theme("C")}]`),
      file("broken.json", "{"),
    ])),
    [["A", "B", "C"], `broken.json: ${broken}`],
  );
  assert.deepEqual(await brought(await files([file("broken.json", "{")])), [[], broken]);
  assert.deepEqual(await brought(await files([file("a.json", "{"), file("b.json", "[]"), file("c", "x")])), [
    [],
    "These couldn't be opened: a.json, b.json, c.",
  ]);
});

test("a code is written in capitals with its dash, as in the Rust crate", () => {
  const one = (text: string, caret?: number) => {
    const [codes, at] = writeCodes(text, caret);
    assert.equal(codes.length, 1, text);
    return [codes[0], at] as const;
  };
  // As it's typed, a letter at a time.
  const typeIn = (keys: string) => [...keys].reduce((text, key) => one(text + key)[0], "");
  for (const [keys, shown] of [
    ["kqmx", "KQMX"],
    ["shjlk", "SHJLK"],
    ["kqmxht", "KQMX-HT"],
    ["kqmxhtzr", "KQMX-HTZR"],
    ["kqmx-htzr", "KQMX-HTZR"],
    ["kqmx htzr", "KQMX-HTZR"],
    // There's no room for a ninth.
    ["kqmxhtzrbb", "KQMX-HTZR"],
    ["https://themespace.app/themes/SHJLK", "https://themespace.app/themes/SHJLK"],
  ])
    assert.equal(typeIn(keys), shown);
  const link = "https://my-site.com/#share=aB-c";
  assert.deepEqual(one(link, 3), [link, 3]);
  assert.deepEqual(one('{"a": 1}', 2), ['{"a": 1}', 2]);
  // The dash can be taken out again, and the caret stays by its letter.
  assert.deepEqual(one("KQMX-", 5), ["KQMX-", 5]);
  assert.deepEqual(one("KQbMXHT", 3), ["KQBM-XHT", 3]);
  assert.deepEqual(one("KQMXbHT", 5), ["KQMX-BHT", 6]);
  // A ninth typed in the middle doesn't push the last one out.
  assert.deepEqual(one("KQbMX-HTZR", 3), ["KQMX-HTZR", 2]);
});

test("a list of codes gets a field for each, as in the Rust crate", () => {
  const link = "https://themespace.app/themes/SHJLK";
  for (const [text, codes] of [
    ["kqmxhtzr\nshjlk\n", ["KQMX-HTZR", "SHJLK"]],
    ["kqmx-htzr, bcdfghjk", ["KQMX-HTZR", "BCDF-GHJK"]],
    [" shjlk bcdf-ghjk ", ["SHJLK", "BCDF-GHJK"]],
    [`shjlk ${link}`, ["SHJLK", link]],
    ["kqmx htzr\n", ["KQMX", "HTZR"]],
    ["shjlk,", ["SHJLK"]],
  ] as const)
    assert.deepEqual(writeCodes(text)[0], codes);
});

test("many entries can be brought in at once, as in the Rust crate", async () => {
  await everything.load();
  const nord = everything.codeOf("nord")!;
  const named = (name: string) => JSON.stringify({ ...presets[9], name });
  const broken = "That JSON is incomplete or has a mistake in it.";
  assert.deepEqual(await brought(entered([nord, named("A"), "{", named("B")], true)), [["Nord", "A", "B"], `JSON 2: ${broken}`]);
  assert.deepEqual(await brought(entered([nord, "{"], true)), [["Nord"], broken]);
});
