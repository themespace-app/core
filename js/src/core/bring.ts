import { showCode } from "../../../lib/codes";
import type { Catalog } from "./catalog";
import { readPasted, type Pasted } from "./link";
import { Gone, lookUp, lookUpPublished, NoTheme, type Login } from "./online";
import type { Added } from "./settings";

/** One thing someone typed, pasted or chose, and how to open it. */
export type Item = { name: string; read: () => Pasted };
/** What came of it. */
export type Brought = {
  themes: Added[];
  /** What to say about the ones that couldn't be opened. */
  problem?: string;
  /** One of them may be private, so signing in may open it. */
  locked: boolean;
  /** The sign-in that was sent has ended. */
  ended: boolean;
};

const isJson = (text: string) => /^[\s\ufeff]*[[{]/.test(text);
const item = (name: string): Item => ({ name, read: () => readPasted(name) });
const notJson = () => {
  throw new Error("That isn't a theme's JSON.");
};
const opens = ({ read }: Item) => {
  try {
    return !!read();
  } catch {
    return false;
  }
};

/** JSON, or codes and links with spaces or commas between. Offline it's only JSON. */
export function typed(text: string, online: boolean): Item[] {
  const whole = item(text.trim());
  if (isJson(text)) return [whole];
  if (!online)
    return [{ ...whole, read: notJson }];
  const parts = text.split(/[\s,]+/).filter(Boolean).map(item);
  if (parts.length < 2) return [whole];
  const some = parts.filter(opens).length;
  // One code can be typed with a space in it. And words that aren't codes are one
  // mistake, not one each.
  if (some < parts.length && !text.includes("/") && (opens(whole) || !some)) return [whole];
  return parts;
}

/** Everything someone entered, each part as `typed` reads it. */
export function entered(entries: readonly string[], online: boolean): Item[] {
  const many = entries.filter(isJson).length > 1;
  let count = 0;
  return entries.flatMap((entry) => {
    const items = typed(entry, online);
    if (!isJson(entry)) return items;
    count++;
    return items.map((it) => ({ ...it, name: many ? `JSON ${count}` : "JSON" }));
  });
}

/**
 * What a field for codes shows while someone types in it, and where its caret goes. Codes
 * are in capitals and get their dash by themselves; links stay as they are. Shipped themes'
 * five letters have no dash, so it comes with the sixth.
 */
export function writeCode(text: string, caret = text.length): [string, number] {
  if (isJson(text)) return [text, caret];
  const written = text.replace(/[^\s,]+/g, (part) => {
    const at = part.search(/[:/.#?]/);
    if (at >= 0) {
      // The start of a link looked like a code until now.
      const start = part.slice(0, at);
      return /[a-z]/.test(start) ? part : start.replaceAll("-", "").toLowerCase() + part.slice(at);
    }
    const letters = part.replaceAll("-", "").toUpperCase(),
      { length } = letters;
    const dash = (length >= 4 && part.indexOf("-") === 4) || (length >= 6 && length <= 8);
    return dash ? `${letters.slice(0, 4)}-${letters.slice(4)}` : letters;
  });
  if (caret >= text.length) return [written, written.length];
  // After the same letters as before.
  let left = text.slice(0, caret).replaceAll("-", "").length,
    place = 0;
  while (left > 0) if (written[place++] !== "-") left--;
  return [written, place];
}

/** Theme files. */
export const files = (chosen: readonly File[]): Promise<Item[]> =>
  Promise.all(
    chosen.map(async (file) => {
      const text = await readFile(file).catch((error: Error) => error);
      return {
        name: file.name,
        read() {
          if (text instanceof Error) throw text;
          if (!isJson(text)) throw new Error("That file isn't a theme. Choose a ThemeSpace JSON file.");
          return readPasted(text);
        },
      };
    }),
  );

/** The text of a theme file. */
async function readFile(file: File): Promise<string> {
  if (file.size > 1024 * 1024) throw new Error("Choose a theme file smaller than 1 MB.");
  return file.text().catch(() => {
    throw new Error("That file couldn't be opened. Choose another.");
  });
}

/** Opens each of them. Only codes and links ask the server, and with the person's sign-in. */
export async function bring(
  items: readonly Item[],
  catalog: Catalog,
  server: string,
  login?: Login,
): Promise<Brought> {
  const themes: Added[] = [],
    problems: { name: string; why: string }[] = [];
  let locked = false,
    ended = false,
    /** One that got no answer isn't followed by a wait for each of the others. */
    silent: Error | undefined;
  const ask = async <T>(open: () => Promise<T>) => {
    if (silent) throw silent;
    try {
      return await open();
    } catch (error) {
      if (!(error instanceof NoTheme || error instanceof Gone)) silent = error as Error;
      throw error;
    }
  };
  for (const { name, read } of items) {
    let called = name;
    try {
      const pasted = read();
      if ("theme" in pasted) themes.push({ theme: pasted.theme });
      else if ("themes" in pasted) {
        if (!pasted.themes.length) throw new Error("This file has no themes.");
        themes.push(...pasted.themes);
      } else if ("published" in pasted)
        themes.push(await ask(() => lookUpPublished(pasted.published, server)));
      else {
        const { code } = pasted;
        called = showCode(code);
        const theme = await catalog.byCode(code);
        themes.push(theme ? { theme, code } : await ask(() => lookUp(code, server, login)));
      }
    } catch (error) {
      if (error instanceof NoTheme) {
        locked = true;
        ended ||= error.ended;
      }
      problems.push({ name: called, why: (error as Error).message });
    }
  }
  const seen = new Set<string>();
  const each = themes.filter((added) => {
    const same = JSON.stringify(added);
    return !seen.has(same) && seen.add(same);
  });
  return { themes: each, problem: explain(problems, !each.length), locked, ended };
}

function explain(problems: { name: string; why: string }[], alone: boolean): string | undefined {
  if (!problems.length) return undefined;
  const [{ name, why }] = problems;
  if (problems.length === 1) return alone || why.includes(name) ? why : `${name}: ${why}`;
  // The first few, and how many more.
  const more = problems.length > 3 ? ` and ${problems.length - 3} more` : "";
  const names = problems.slice(0, 3).map((p) => p.name).join(", ") + more;
  return problems.every((p) => p.why === why)
    ? `${why} (${names})`
    : `These couldn't be opened: ${names}.`;
}
