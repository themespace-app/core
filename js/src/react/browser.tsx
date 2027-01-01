import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Appearance, Theme } from "../../../lib/theme";
import { writeCodes } from "../core/bring";
import { explore, savedThemes, type Found as Published } from "../core/online";
import { circle } from "../core/preview";
import { collections, community, type Collection } from "../../../lib/collections";
import { has, nearest, search, type Added } from "../core/settings";
import { AccountLine, count, Offer, SignInStep, Waiting, type Account, type Online } from "./account";
import { cardOf, Cards, Found, Pair, Tool, type Actions, type Card } from "./cards";
import { Add, Back, Both, Close, Down, Globe, Import, Moon, Search, Sun } from "./icons";
import { Menu } from "./menu";
import { useBeforePaint, useSession, useStore, useThemeSpace } from "./provider";

const pageSize = 24;
export type Tab = "all" | "favorites" | "mine" | "in-use" | "collections";
export type Browsing = {
  tab: Tab;
  /** The open collection. Without one, that tab lists them all. */
  collection?: string;
  /** Leaves out themes that are only for the other one. */
  side?: Appearance;
  importing: boolean;
};
const tabs: [Tab, string][] = [
  ["all", "All"],
  ["favorites", "Favorites"],
  ["mine", "Mine"],
  ["in-use", "In use"],
  ["collections", "Collections"],
];
type Shared = Online & {
  account: Account;
  message: ReactNode;
  at: Browsing;
  onMove: (to: Partial<Browsing>) => void;
  onClose: () => void;
};

/** "Add a theme": every theme, and a way to bring one in. */
export function Browser({
  popup,
  ...rest
}: Shared & {
  popup: boolean;
  actions: Actions;
  onUse: (card: Card, only?: Appearance) => void;
}) {
  const { account, at, onMove, onClose, message, online } = rest;
  const { catalog } = useStore();
  const [query, setQuery] = useState("");
  const title = at.importing ? "Import themes" : "Add a theme";
  const page = (
    <div className="tsp-page">
      <div className="tsp-row tsp-top">
        {at.importing && (online || catalog.hasMore) && (
          <Tool hint="Back" onClick={() => onMove({ importing: false })}>
            <Back />
          </Tool>
        )}
        <h3 tabIndex={-1} data-tsp-start>
          {title}
        </h3>
        <AccountLine account={account} />
        <Tool hint="Close" onClick={onClose}>
          <Close />
        </Tool>
      </div>
      {at.importing ? (
        <Importing {...rest} />
      ) : (
        <Library {...rest} query={query} onQuery={setQuery} message={message} />
      )}
    </div>
  );
  return popup ? (
    <Dialog title={title} fits={at.importing} onClose={onClose}>
      {page}
    </Dialog>
  ) : (
    page
  );
}

/** Over the whole window. The browser keeps the keyboard inside, and gives it back. */
function Dialog({
  title,
  fits,
  onClose,
  children,
}: {
  title: string;
  /** As tall as what's in it, instead of one size as lists come and go. */
  fits: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    pressed = useRef(false);
  useLayoutEffect(() => {
    const shown = dialog.current!;
    shown.showModal();
    shown.querySelector<HTMLElement>("[data-tsp-start]")?.focus();
    return () => shown.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      className="tsp-root tsp-dialog"
      data-fits={fits || undefined}
      aria-label={title}
      onCancel={(event) => {
        // A file window that was closed says so here too.
        if (event.target !== dialog.current) return;
        event.preventDefault();
        onClose();
      }}
      // Only a press that began and ended on the shade is one on the shade.
      onPointerDown={(event) => (pressed.current = event.target === dialog.current)}
      onClick={(event) => pressed.current && event.target === dialog.current && onClose()}
    >
      {children}
    </dialog>
  );
}

function Library({
  online,
  server,
  account,
  message,
  at,
  onMove,
  actions,
  onUse,
  query,
  onQuery,
}: Shared & {
  actions: Actions;
  onUse: (card: Card, only?: Appearance) => void;
  query: string;
  onQuery: (query: string) => void;
}) {
  const { settings } = useThemeSpace(),
    { catalog } = useStore(),
    { say } = useSession();
  const [shown, setShown] = useState(pageSize),
    [loaded, setLoaded] = useState(false),
    // As the tab was opened, so one that loses its star doesn't jump away.
    [starred, setStarred] = useState(settings.favorites);
  useEffect(() => {
    let here = true;
    // Without the rest of them the first ones are still worth showing.
    catalog.load().then(() => here && setLoaded(true), () => {});
    return () => {
      here = false;
    };
  }, [catalog]);
  const all = useMemo(
    () => collections([...catalog.themes, ...catalog.rest()]),
    // `loaded` is when there's more of the rest.
    [catalog, loaded],
  );
  const hasCollections = online || all.length > 0;
  const tab = at.tab === "collections" && !hasCollections ? "all" : at.tab,
    inside = tab === "collections" ? at.collection : undefined,
    isPublished = online && inside === community,
    isChoosing = tab === "collections" && !inside;
  const wanted = query.trim();
  const published = useExplore(isPublished, wanted, server),
    saved = useSaved(tab === "mine", account);
  function open(next: Tab, collection?: string) {
    say(undefined);
    setShown(pageSize);
    setStarred(settings.favorites);
    onMove({ tab: next, collection });
  }

  const mine = settings.added.map((a) => a.theme),
    every = [...catalog.themes, ...mine, ...catalog.rest()];
  const local: Record<Tab, readonly Theme[]> = {
    all: every,
    favorites: starred.flatMap((id) => every.find((t) => t.id === id) ?? []),
    mine,
    "in-use": [...new Map([settings.light, settings.dark].map((t) => [t.id, t])).values()],
    collections: all.find((c) => c.name === inside)?.themes ?? [],
  };
  const theirs = isPublished
    ? published.found
    : tab === "mine"
      ? saved.found.filter((f) => !settings.added.some((a) => a.code === f.code))
      : [];
  const fits = (theme: Theme) => !at.side || has(theme, at.side);
  // Results of the search before this one are still here at first.
  const matching = new Set(search(theirs.map((f) => f.theme), wanted));
  const list: Card[] = [
    ...search(local[tab], wanted).map((theme) => cardOf(settings, theme, catalog)),
    ...theirs.filter((f) => matching.has(f.theme)).map((f) => ({ ...f, found: true })),
  ].filter((card) => fits(card.theme));
  const left = list.length - shown;
  const missing = tab === "mine" && (saved.problem || saved.loading) && (
    <div className="tsp-row tsp-quiet" role="status">
      {saved.problem ? (
        <>
          {saved.problem}
          <button type="button" className="tsp-button" onClick={saved.retry}>
            Try again
          </button>
        </>
      ) : (
        <Waiting>Loading your ThemeSpace themes…</Waiting>
      )}
    </div>
  );
  return (
    <>
      <div className="tsp-row tsp-finding">
        <div className="tsp-search">
          <Search />
          <input
            type="search"
            className="tsp-input"
            aria-label="Search themes"
            placeholder="Search names and authors"
            value={query}
            onChange={(event) => {
              onQuery(event.target.value);
              setShown(pageSize);
              // A search is for themes, not for the names of collections.
              if (isChoosing && event.target.value.trim()) open("all");
            }}
          />
        </div>
        <button
          type="button"
          className="tsp-button"
          onClick={() => {
            say(undefined);
            onMove({ importing: true });
          }}
        >
          <Import />
          Import
        </button>
      </div>
      <div className="tsp-tabs">
        <div role="group" aria-label="Which themes to show">
          {tabs
            .filter(([key]) => key !== "collections" || hasCollections)
            .map(([key, label]) => (
              <button key={key} type="button" aria-pressed={tab === key} onClick={() => open(key)}>
                {label}
              </button>
            ))}
        </div>
        <Side
          side={at.side}
          onChange={(side) => {
            setShown(pageSize);
            onMove({ side });
          }}
        />
      </div>
      {inside && (
        <div className="tsp-row">
          <Tool hint="All collections" onClick={() => open("collections")}>
            <Back />
          </Tool>
          <strong>{inside}</strong>
        </div>
      )}
      {message}
      {tab === "mine" && account.signingIn && <SignInStep account={account} />}
      {tab === "mine" && account.hasAccount && !account.login && !account.signingIn && (
        <Offer
          why="Sign in to see your ThemeSpace themes."
          action="Sign in"
          onClick={() => void account.enter()}
        />
      )}
      <div key={`${tab} ${inside}`} className="tsp-list">
        {isChoosing ? (
          <Collections
            all={all
              .map(({ name, themes }) => ({ name, themes: themes.filter(fits) }))
              .filter((c) => c.themes.length > 0)}
            online={online}
            side={at.side}
            onOpen={(name) => open("collections", name)}
          />
        ) : list.length > 0 ? (
          <Cards browsing list={list.slice(0, shown)} actions={actions} onUse={onUse} />
        ) : (
          !missing && (
            <div className="tsp-empty" role="status">
              <Nothing
                tab={tab}
                side={at.side}
                searching={!!wanted}
                published={isPublished ? published : undefined}
              />
            </div>
          )
        )}
        {missing}
        {tab === "all" && wanted && online && (
          <button
            type="button"
            className="tsp-button tsp-middle"
            onClick={() => open("collections", community)}
          >
            <Search />
            Search ThemeSpace for “{wanted}”
          </button>
        )}
        {left > 0 && (
          <button
            type="button"
            className="tsp-button"
            onClick={() => setShown(shown + pageSize * 2)}
          >
            Show more ({left} left)
          </button>
        )}
      </div>
    </>
  );
}

/** Light, dark or both, at the end of the tabs. */
function Side({ side, onChange }: { side?: Appearance; onChange: (side?: Appearance) => void }) {
  const choices = [
    [undefined, "All"],
    ["light", "Light"],
    ["dark", "Dark"],
  ] as const;
  const name = choices.find(([value]) => value === side)![1];
  return (
    <Menu
      label={`Light or dark: ${name}`}
      hint="Light or dark"
      className="tsp-tool tsp-side"
      items={choices.map(([value, label]) => ({
        label,
        on: value === side,
        run: () => onChange(value),
      }))}
    >
      {side === "light" ? <Sun /> : side === "dark" ? <Moon /> : <Both />}
      <Down />
    </Menu>
  );
}

/** The collections to choose from, each with its first few themes. */
function Collections({
  all,
  online,
  side,
  onOpen,
}: {
  all: Collection[];
  online: boolean;
  side?: Appearance;
  onOpen: (name: string) => void;
}) {
  const card = (name: string, about: string, picture: ReactNode) => (
    <li key={name} className="tsp-card tsp-collection">
      <div className="tsp-circles">{picture}</div>
      <div className="tsp-name">
        <button type="button" className="tsp-use" onClick={() => onOpen(name)}>
          {name}
        </button>
        <p>{about}</p>
      </div>
    </li>
  );
  const cards = all.map(({ name, themes }) =>
    card(
      name,
      count(themes),
      themes.slice(0, 4).map((theme) => (
        <span
          key={theme.id}
          className="tsp-picture"
          style={circle(theme, side ?? nearest(theme, "dark"))}
        />
      )),
    ),
  );
  if (online) {
    const first = all.filter((c) => c.name === "Classics" || c.name === "ThemeSpace").length;
    cards.splice(first, 0, card(community, "Published on ThemeSpace", <Globe />));
  }
  return cards.length > 0 ? (
    <ul className="tsp-cards">{cards}</ul>
  ) : (
    <div className="tsp-empty" role="status">
      <Nothing tab="collections" side={side} searching={false} />
    </div>
  );
}

/** Why there are no cards. */
function Nothing({
  tab,
  side,
  searching,
  published,
}: {
  tab: Tab;
  side?: Appearance;
  searching: boolean;
  /** Where they'd come from, when that's online. */
  published?: ReturnType<typeof useExplore>;
}) {
  if (published?.problem)
    return (
      <>
        <p>{published.problem}</p>
        <button type="button" className="tsp-button" onClick={published.retry}>
          Try again
        </button>
      </>
    );
  if (published?.loading) return <Waiting>Loading themes from ThemeSpace…</Waiting>;
  const [title, hint] = searching
    ? ["No themes found", "Try another name or author."]
    : side
      ? [`No ${side} themes here`, "Show all to see the others."]
      : published
        ? ["Nothing published yet", "Publish the first on themespace.app."]
        : tab === "favorites"
          ? ["No favorites yet", "Star a theme, and it's here next time."]
          : ["No themes of your own yet", "Import one, or close this and create one."];
  return (
    <>
      <strong>{title}</strong>
      <p>{hint}</p>
    </>
  );
}

const example = `{\n  "schemaVersion": 1,\n  "name": "Rosewood",\n  "modes": { … }\n}`;

/** The ways to bring in a theme. Offline there's nowhere to look a code up. */
const ways = [
  ["codes", "Codes"],
  ["files", "Files"],
  ["json", "JSON"],
] as const;

/** Bringing in themes with files or pasted JSON, and online with codes or links. */
function Importing({ account, message, online, onMove, onClose }: Shared) {
  const { say, message: said } = useSession(),
    { catalog } = useStore();
  const [way, setWay] = useState<(typeof ways)[number][0]>(online ? "codes" : "files"),
    [codes, setCodes] = useState([""]),
    [jsons, setJsons] = useState([""]);
  const { found } = account;
  const waiting = account.busy || !!account.signingIn,
    one = way === "codes" ? "code" : "JSON",
    fields = way === "codes" ? codes : way === "json" ? jsons : [],
    entered = fields.map((text) => text.trim()).filter(Boolean);
  const trying = useRef<HTMLButtonElement>(null);
  useBeforePaint(() => trying.current?.focus(), [found]);
  const isWrong = (code: string) =>
    !!said?.problem && !!code.trim() && (entered.length === 1 || said.text.includes(code.trim()));
  if (found && found.length > 1)
    return <Several key={found.map((f) => f.theme.id).join()} found={found} account={account} message={message} />;
  if (found)
    return (
      <div className="tsp-importing">
        {message}
        <SignInStep account={account} />
        <div className="tsp-fields">
          <Found card={found[0]} />
        </div>
        <div className="tsp-row tsp-end">
          <Another account={account} />
          <button type="button" className="tsp-button" onClick={() => account.addFound(found)}>
            <Add />
            Add
          </button>
          <button
            ref={trying}
            type="button"
            className="tsp-button tsp-primary"
            onClick={account.tryFound}
          >
            Try it
          </button>
        </div>
      </div>
    );
  return (
    <form
      className="tsp-importing"
      onSubmit={(event) => {
        event.preventDefault();
        if (entered.length && !waiting) void account.bring(entered);
      }}
    >
      <div className="tsp-tabs">
        <div role="group" aria-label="How to import">
          {ways
            .filter(([key]) => online || key !== "codes")
            .map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={way === key}
                onClick={() => {
                  setWay(key);
                  say(undefined);
                }}
              >
                {label}
              </button>
            ))}
        </div>
      </div>
      {message}
      <SignInStep account={account} />
      <div className="tsp-fields">
        {way === "codes" && (
          <Entries
            title="Theme codes or links"
            one="code"
            hint="From a theme's page on ThemeSpace, or someone who shared theirs."
            all={codes}
            onChange={setCodes}
            disabled={waiting}
            field={(code, set, rest) => (
              <input
                {...rest}
                aria-invalid={isWrong(code)}
                value={code}
                placeholder="KQMX-HTZR"
                autoComplete="off"
                autoCapitalize="characters"
                onChange={({ currentTarget: input }) => {
                  const [all, caret] = writeCodes(input.value, input.selectionStart ?? undefined);
                  if (all[0] !== input.value) {
                    input.value = all[0];
                    input.setSelectionRange(caret, caret);
                  }
                  set(...all);
                }}
                onPaste={(event) => {
                  // A field with one line would join the lines of a list.
                  const list = event.clipboardData.getData("text").trim();
                  if (!list.includes("\n")) return;
                  event.preventDefault();
                  const { value, selectionStart: from, selectionEnd: to } = event.currentTarget;
                  set(...writeCodes(value.slice(0, from!) + list + value.slice(to!))[0]);
                }}
              />
            )}
          />
        )}
        {way === "files" && (
          <DropBox
            title="Theme files"
            hint="Drop ThemeSpace .json files, or choose them"
            action={
              <>
                <Import />
                Choose files
              </>
            }
            accept=".json,application/json"
            disabled={waiting}
            many
            onFiles={(chosen) => void account.bringFiles(chosen)}
          />
        )}
        {way === "json" && (
          <Entries
            title="Theme JSON"
            one="JSON"
            all={jsons}
            onChange={setJsons}
            disabled={waiting}
            field={(json, set, rest) => (
              <textarea
                {...rest}
                rows={8}
                value={json}
                placeholder={example}
                onChange={(event) => set(event.currentTarget.value)}
              />
            )}
          />
        )}
      </div>
      <div className="tsp-row tsp-end">
        {account.busy ? (
          <Waiting>Looking it up…</Waiting>
        ) : (
          way !== "files" && (
            <button
              type="button"
              className="tsp-button"
              aria-label={`Add another ${one}`}
              disabled={waiting || !fields.at(-1)!.trim()}
              onClick={() => {
                (way === "codes" ? setCodes : setJsons)([...fields, ""]);
                say(undefined);
              }}
            >
              <Add />
              <span>
                Add another<span className="tsp-word"> {one}</span>
              </span>
            </button>
          )
        )}
        <span className="tsp-apart" />
        {!account.signingIn && (
          <button
            type="button"
            className="tsp-button"
            onClick={() => {
              say(undefined);
              if (online || catalog.hasMore) onMove({ importing: false });
              else onClose();
            }}
          >
            Cancel
          </button>
        )}
        {/* A file comes in as soon as it's chosen. */}
        {way !== "files" && (
          <button
            className={`tsp-button${entered.length && !waiting ? " tsp-primary" : ""}`}
            disabled={!entered.length || waiting}
          >
            <Add />
            Import
          </button>
        )}
      </div>
    </form>
  );
}

type FieldProps = {
  className: string;
  readOnly: boolean;
  spellCheck: false;
  "aria-label"?: string;
};

/** Fields for one kind of thing to import. */
function Entries({
  title,
  one,
  all,
  onChange,
  disabled,
  hint,
  field,
}: {
  title: string;
  /** What one of them is called. */
  one: string;
  all: string[];
  onChange: (all: string[]) => void;
  disabled: boolean;
  hint?: string;
  /** A field that's given several takes the first, and the others get their own. */
  field: (text: string, set: (...texts: string[]) => void, rest: FieldProps) => ReactNode;
}) {
  const { say } = useSession();
  const last = useRef<HTMLDivElement>(null),
    count = useRef(all.length);
  useBeforePaint(() => {
    // One that was just added is there to type in.
    if (all.length > count.current) {
      last.current?.querySelector<HTMLElement>("input, textarea")?.focus();
      last.current?.scrollIntoView({ block: "nearest" });
    }
    count.current = all.length;
  }, [all.length]);
  const change = (next: string[]) => {
    onChange(next);
    say(undefined);
  };
  const show = (i: number, name?: string) =>
    field(all[i], (...texts) => change(all.flatMap((old, at) => (at === i ? texts : old))), {
      className: "tsp-input",
      readOnly: disabled,
      spellCheck: false,
      "aria-label": name,
    });
  return (
    <div className="tsp-entries">
      <label className="tsp-field">
        {title}
        {show(0)}
      </label>
      {all.slice(1).map((_, i) => (
        <div key={i} ref={i === all.length - 2 ? last : undefined} className="tsp-entry">
          {show(i + 1, `${title} ${i + 2}`)}
          <Tool
            hint="Remove"
            label={`Remove ${one} ${i + 2}`}
            onClick={() => !disabled && change(all.filter((_, at) => at !== i + 1))}
          >
            <Close />
          </Tool>
        </div>
      ))}
      {hint && <p className="tsp-quiet">{hint}</p>}
    </div>
  );
}

function Another({ account }: { account: Account }) {
  const { say } = useSession();
  return (
    <button
      type="button"
      className="tsp-button"
      onClick={() => {
        say(undefined);
        account.forget();
      }}
    >
      Choose another
    </button>
  );
}

/** Several themes someone brought, to choose which to keep. */
function Several({
  found,
  account,
  message,
}: {
  found: Added[];
  account: Account;
  message: ReactNode;
}) {
  const [left, setLeft] = useState<ReadonlySet<Added>>(new Set());
  const chosen = found.filter((added) => !left.has(added)),
    all = useRef<HTMLInputElement>(null);
  useBeforePaint(() => all.current!.focus(), []);
  useBeforePaint(() => {
    all.current!.indeterminate = left.size > 0 && chosen.length > 0;
  });
  return (
    <form
      className="tsp-importing"
      onSubmit={(event) => {
        event.preventDefault();
        if (chosen.length) account.addFound(chosen);
      }}
    >
      {message}
      <SignInStep account={account} />
      <div className="tsp-fields">
        <div className="tsp-several">
          <label className="tsp-pick">
            <input
              ref={all}
              type="checkbox"
              checked={!left.size}
              onChange={() => setLeft(new Set(left.size ? [] : found))}
            />
            <strong>All {count(found)}</strong>
          </label>
          {found.map((added, i) => (
            <label key={i} className="tsp-pick">
              <input
                type="checkbox"
                checked={!left.has(added)}
                onChange={() => {
                  const next = new Set(left);
                  if (!next.delete(added)) next.add(added);
                  setLeft(next);
                }}
              />
              <Pair theme={added.theme} />
              <span className="tsp-name">
                <strong>{added.theme.name}</strong>
                <span>By {added.theme.author}</span>
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="tsp-row tsp-end">
        <Another account={account} />
        <button
          className={`tsp-button${chosen.length ? " tsp-primary" : ""}`}
          disabled={!chosen.length || account.busy}
        >
          <Add />
          Add {count(chosen)}
        </button>
      </div>
    </form>
  );
}

/** Takes files, chosen or dropped. */
export function DropBox({
  title,
  hint,
  action,
  accept,
  disabled,
  many = false,
  onFiles,
}: {
  title: string;
  hint: string;
  action: ReactNode;
  accept: string;
  disabled: boolean;
  /** Takes more than one at once. */
  many?: boolean;
  onFiles: (files: File[]) => void;
}) {
  const picker = useRef<HTMLInputElement>(null),
    [over, setOver] = useState(false);
  return (
    <div
      className="tsp-drop"
      data-over={over || undefined}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setOver(!disabled);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        const dropped = [...event.dataTransfer.files].slice(0, many ? undefined : 1);
        if (dropped.length && !disabled) onFiles(dropped);
      }}
    >
      <div>
        <strong>{title}</strong>
        <p className="tsp-quiet">{hint}</p>
      </div>
      <button
        type="button"
        className="tsp-button"
        disabled={disabled}
        onClick={() => picker.current!.click()}
      >
        {action}
      </button>
      <input
        ref={picker}
        type="file"
        hidden
        multiple={many}
        aria-label={title}
        accept={accept}
        onChange={(event) => {
          const chosen = [...event.target.files!];
          // The same file can be chosen again.
          event.target.value = "";
          if (chosen.length) onFiles(chosen);
        }}
      />
    </div>
  );
}

/** Searches what's published, once typing rests. Asks nothing until it's wanted. */
function useExplore(wanted: boolean, query: string, server: string) {
  type Answer = { query: string; found: Published[]; problem?: string };
  const [answer, setAnswer] = useState<Answer>(),
    [tries, setTries] = useState(0);
  const loaded = !!answer && answer.query === query;
  useEffect(() => {
    if (!wanted || loaded) return;
    const stop = new AbortController();
    const wait = setTimeout(
      () =>
        explore(query, server, stop.signal).then(
          (found) => setAnswer({ query, found }),
          (error: Error) =>
            !stop.signal.aborted && setAnswer({ query, found: [], problem: error.message }),
        ),
      answer ? 350 : 0,
    );
    return () => {
      clearTimeout(wait);
      stop.abort();
    };
    // `answer` only decides how long to wait.
  }, [wanted, loaded, query, server, tries]);
  return {
    // What was found before stays until the new answer is here.
    found: answer?.found ?? [],
    problem: loaded ? answer.problem : undefined,
    loading: !loaded,
    retry: () => {
      setAnswer(undefined);
      setTries(tries + 1);
    },
  };
}

/** The themes of the account someone's signed in to, asked for once. */
function useSaved(wanted: boolean, { login, ended }: Account) {
  const [answer, setAnswer] = useState<{ token: string; found: Published[]; problem?: string }>();
  const token = login?.token,
    loaded = !!answer && answer.token === token;
  useEffect(() => {
    if (!wanted || !login || loaded) return;
    let here = true;
    savedThemes(login).then(
      (found) => {
        if (!here) return;
        if (found) setAnswer({ token: login.token, found });
        else ended();
      },
      (error: Error) =>
        here && setAnswer({ token: login.token, found: [], problem: error.message }),
    );
    return () => {
      here = false;
    };
    // `ended` is another function each time.
  }, [wanted, login, loaded]);
  return {
    found: loaded ? answer.found : [],
    problem: loaded ? answer.problem : undefined,
    loading: !!login && !loaded,
    retry: () => setAnswer(undefined),
  };
}
