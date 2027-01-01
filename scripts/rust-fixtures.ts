import { readFileSync, writeFileSync } from "node:fs";
import { rustFiles } from "../lib/rust-fixtures";

const at = (file: string) =>
  new URL(`../rust/themespace/${file}`, import.meta.url);
const files = await rustFiles();

// People have copied these codes, so they must keep working.
const codes = "data/codes.json";
const next = JSON.parse(files[codes]) as Record<string, string>;
const lost = Object.entries(
  JSON.parse(readFileSync(at(codes), "utf8")) as Record<string, string>,
).filter(([code, id]) => next[code] !== id);
if (lost.length)
  throw new Error(
    `Keep these codes by adding them to data/kept-codes.json:\n${lost
      .map(([code, id]) => `  "${id}": "${code}"`)
      .join(",\n")}`,
  );

// The themes repository has them too, for who looks there.
writeFileSync(
  new URL("../data/starters.json", import.meta.url),
  files["data/themes.json"],
);
for (const [file, text] of Object.entries(files)) {
  writeFileSync(at(file), text);
  console.log(`rust/themespace/${file}`);
}
